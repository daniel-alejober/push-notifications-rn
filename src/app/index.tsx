import { ThemedView } from "@/components/ThemedView";
import { Colors } from "@/constants/theme";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { FlatList, Pressable, Text, useColorScheme, View } from "react-native";

export default function HomeScreen() {
  const { channels, expoPushToken, notifications, schedulePushNotification } =
    usePushNotifications();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  return (
    <ThemedView safe>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "space-around",
        }}
      >
        <Text style={{ color: theme.text }}>
          Your expo push token: {expoPushToken}
        </Text>

        <FlatList
          data={notifications}
          keyExtractor={(item, index) => `${item.request.identifier}${index}`}
          renderItem={({ item }) => (
            <ThemedView>
              <Text style={{ color: theme.text }}>
                {item.request.content.title}
              </Text>
              <Text style={{ color: theme.text }}>
                {item.request.content.body}
              </Text>
              <Text style={{ color: theme.text }}>
                {JSON.stringify(item.request.content.data, null, 2)}
              </Text>
            </ThemedView>
          )}
          ItemSeparatorComponent={() => (
            <View
              style={{ height: 1, backgroundColor: "gray", opacity: 0.5 }}
            ></View>
          )}
        />

        <Text style={{ color: theme.text }}>
          {`Channels: ${JSON.stringify(
            channels.map((c) => c.id),
            null,
            2,
          )}`}
        </Text>

        <Pressable
          onPress={async () => {
            await schedulePushNotification({
              title: "Notificacion :D",
              body: "bodyyy",
              data: {},
            });
          }}
          style={({ pressed }) => ({
            backgroundColor: pressed ? theme.primaryPressed : theme.primary,
            paddingVertical: 12,
            paddingHorizontal: 20,
            borderRadius: 8,
            alignItems: "center",
            justifyContent: "center",
          })}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 16,
              fontWeight: "600",
            }}
          >
            Press to schedule a notification
          </Text>
        </Pressable>
      </View>
    </ThemedView>
  );
}

// var admin = require("firebase-admin");

// var serviceAccount = require("path/to/serviceAccountKey.json");

// admin.initializeApp({
//   credential: admin.credential.cert(serviceAccount),
// });
