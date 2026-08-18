import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { router, useRootNavigationState } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

interface NotificacionOptions {
  title: string;
  body: string;
  data: Record<string, unknown>;
}

/**
 * ID del canal de notificaciones utilizado en Android.
 *
 * Android requiere un Notification Channel para las notificaciones.
 */
const NOTIFICATION_CHANNEL_ID = "myNotificationChannel";

/**
 * Configuración global de cómo debe comportarse una notificación
 * cuando la aplicación está en primer plano.
 *
 * Sin esta configuración, el comportamiento de las notificaciones
 * puede variar dependiendo de la plataforma y versión de Android/iOS.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    // No reproducir sonido cuando la app está en foreground.
    shouldPlaySound: false,

    // No modificar el badge de la aplicación.
    shouldSetBadge: false,

    // Mostrar un banner.
    shouldShowBanner: true,

    // Mostrar la notificación en la lista de notificaciones.
    shouldShowList: true,
  }),
});

/**
 * Programa una notificación local para ejecutarse después de 2 segundos.
 *
 * IMPORTANTE:
 * Esta función NO envía una notificación push desde un servidor.
 * La notificación es programada directamente en el dispositivo.
 */
const schedulePushNotification = async (
  options: NotificacionOptions,
): Promise<void> => {
  const { title, body, data } = options;

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: "default",
    },

    // La notificación se ejecutará 2 segundos después.
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
    },
  });
};

/**
 * Registra la aplicación para recibir notificaciones push.
 *
 * Este proceso hace varias cosas:
 *
 * 1. Crea el Notification Channel en Android.
 * 2. Consulta los permisos actuales.
 * 3. Solicita permisos si todavía no fueron concedidos.
 * 4. Obtiene el projectId de Expo/EAS.
 * 5. Obtiene el Expo Push Token.
 */
const registerForPushNotificationsAsync = async (): Promise<
  string | undefined
> => {
  /**
   * Android necesita un Notification Channel.
   *
   * El canal determina características como:
   * - importancia
   * - vibración
   * - sonido
   * - etc.
   */
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: "Push Notifications",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  /**
   * Primero consultamos si el usuario ya concedió permisos.
   */
  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  let finalStatus = existingStatus;

  /**
   * Si todavía no tenemos permisos, mostramos el diálogo
   * del sistema para solicitarlos.
   */
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();

    finalStatus = status;
  }

  /**
   * El usuario rechazó los permisos.
   *
   * No podemos obtener correctamente el token para recibir
   * notificaciones push.
   */
  if (finalStatus !== "granted") {
    console.warn("El usuario no concedió permisos para las notificaciones.");

    return undefined;
  }

  try {
    /**
     * Obtenemos el ID del proyecto de Expo/EAS.
     *
     * expoConfig:
     * Se obtiene normalmente cuando ejecutamos la aplicación
     * con la configuración de Expo.
     *
     * easConfig:
     * Puede estar disponible dependiendo de cómo se haya
     * construido la aplicación.
     */
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      throw new Error("No se encontró el projectId de Expo/EAS.");
    }

    /**
     * Obtiene el Expo Push Token.
     *
     * Este token identifica la instalación de nuestra aplicación
     * ante Expo Push Service.
     */
    const token = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;

    console.log("Expo Push Token:", token);

    return token;
  } catch (error) {
    /**
     * No debemos guardar el error como si fuera un token.
     *
     * Antes tenías:
     *
     * token = `${e}`;
     *
     * Eso podía hacer que expoPushToken contuviera algo como:
     *
     * "[Error: Unable to get Firebase...]"
     *
     * Es mejor registrar el error y devolver undefined.
     */
    console.error("Error obteniendo el Expo Push Token:", error);

    return undefined;
  }
};

export const usePushNotifications = () => {
  /**
   * Expo Push Token de la instalación actual.
   */
  const [expoPushToken, setExpoPushToken] = useState<string>("");

  /**
   * Lista de Notification Channels disponibles en Android.
   */
  const [channels, setChannels] = useState<Notifications.NotificationChannel[]>(
    [],
  );

  const [pendingNotification, setPendingNotification] = useState<string | null>(
    null,
  );

  //useRootNavigationState() sirve para saber cuando la aplicacion ya ha sido cargada con exito
  const rootNavigationState = useRootNavigationState();

  /**
   * Historial de notificaciones recibidas mientras
   * la aplicación está ejecutándose.
   */
  const [notifications, setNotifications] = useState<
    Notifications.Notification[]
  >([]);

  /**
   * useCallback evita crear una nueva referencia de esta función
   * en cada render del componente.
   */
  const scheduleNotification = useCallback(
    async (options: NotificacionOptions): Promise<void> => {
      await schedulePushNotification(options);
    },
    [],
  );

  /**
   * Configuración inicial del sistema de notificaciones.
   */
  useEffect(() => {
    /**
     * useEffect no puede ser async directamente:
     *
     * ❌ useEffect(async () => {})
     *
     * Por eso definimos una función async dentro del efecto.
     */
    const initializeNotifications = async () => {
      /**
       * Obtenemos el token push.
       */
      const token = await registerForPushNotificationsAsync();

      /**
       * Si obtuvimos correctamente el token,
       * lo guardamos en el estado.
       */
      if (token) {
        setExpoPushToken(token);
      }

      /**
       * Los Notification Channels solamente existen en Android.
       */
      if (Platform.OS === "android") {
        const notificationChannels =
          await Notifications.getNotificationChannelsAsync();

        setChannels(notificationChannels ?? []);
      }
    };

    /**
     * Ejecutamos la inicialización.
     */
    initializeNotifications();

    /**
     * Listener que se ejecuta cuando recibimos una notificación
     * mientras la aplicación está abierta.
     */
    const notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        setNotifications((previousNotifications) => [
          notification,
          ...previousNotifications,
        ]);
      },
    );

    /**
     * Listener que se ejecuta cuando el usuario interactúa
     * con una notificación.
     *
     * Por ejemplo:
     * - toca la notificación
     * - abre la notificación desde el notification tray
     */
    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("El usuario interactuó con una notificación:", response);

        //* el chatId es una variable que nosotros ponemos en la data
        const chatId = response.notification.request.content.data?.chatId;
        if (typeof chatId === "string") setPendingNotification(chatId);
      });

    //*Nos va a ayudar a tomar la ultima notificacion que llego
    const handleInitialNotificationResponse = () => {
      const response = Notifications.getLastNotificationResponse();
      const chatId = response?.notification.request.content.data?.chatId;
      if (typeof chatId === "string") setPendingNotification(chatId);
    };

    handleInitialNotificationResponse();

    /**
     * Cleanup.
     *
     * Cuando el componente se desmonta eliminamos los listeners
     * para evitar memory leaks y listeners duplicados.
     */
    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  useEffect(() => {
    if (!rootNavigationState.key) return;
    if (!pendingNotification) return;
    router.push(`/chat/${pendingNotification}`);
    setPendingNotification(null);
  }, [pendingNotification, rootNavigationState.key]);

  /**
   * Exponemos al componente todo lo necesario para trabajar
   * con las notificaciones.
   */
  return {
    expoPushToken,
    notifications,
    channels,
    schedulePushNotification: scheduleNotification,
  };
};
