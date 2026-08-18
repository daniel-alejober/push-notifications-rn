// Hook de React para ejecutar la animación cuando el componente se monta.
import { useEffect } from "react";

// Indicador de carga y utilidades para crear estilos.
import { ActivityIndicator, StyleSheet } from "react-native";

// Componentes y hooks de Reanimated para crear una animación fluida
// que se ejecuta en el hilo de la UI.
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withTiming,
} from "react-native-reanimated";

// Permite ejecutar una función de React Native (JS Thread)
// desde un worklet de Reanimated (UI Thread).
import { scheduleOnRN } from "react-native-worklets";

interface Props {
  // Se ejecuta cuando termina la animación para informar
  // al componente padre que el overlay puede desmontarse.
  onFinish: () => void;
}

export function SplashOverlay({ onFinish }: Props) {
  // Valor compartido entre el hilo de JavaScript y el hilo de la UI.
  // Comienza con opacidad 1 (completamente visible).
  const opacity = useSharedValue(1);

  // Cuando el componente aparece en pantalla iniciamos la animación.
  useEffect(() => {
    // Espera 300 ms antes de comenzar el fade out.
    opacity.value = withDelay(
      300,

      // Anima la opacidad de 1 a 0 durante 600 ms.
      withTiming(0, { duration: 600 }, (finished) => {
        "worklet";

        // Cuando la animación termina correctamente...
        if (finished) {
          // ...ejecutamos onFinish en el hilo de JavaScript para que
          // el componente padre elimine este overlay del árbol.
          scheduleOnRN(onFinish);
        }
      }),
    );
  }, []);

  // Convierte el valor compartido en un estilo animado.
  // Cada vez que cambia "opacity", Reanimated actualiza la vista
  // sin pasar por un nuevo render de React.
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    // Vista que cubre toda la pantalla y aplica la animación de opacidad.
    <Animated.View style={[styles.container, animatedStyle]}>
      {/* Indicador de carga mostrado durante la transición */}
      <ActivityIndicator size={40} color="#FFF" />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    // Hace que el overlay ocupe toda la pantalla.
    ...StyleSheet.absoluteFill,

    // Mismo color utilizado por el Splash Screen nativo para que
    // la transición sea imperceptible.
    backgroundColor: "#208AEF",

    // Centra el ActivityIndicator.
    justifyContent: "center",
    alignItems: "center",

    // Asegura que el overlay quede por encima del resto de la aplicación.
    zIndex: 9999,
  },
});
