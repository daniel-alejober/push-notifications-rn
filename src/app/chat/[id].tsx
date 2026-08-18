import { ThemedView } from "@/components/ThemedView";
import { useLocalSearchParams } from "expo-router";
import { Text } from "react-native";

const ChatByIdScreen = () => {
  const { id } = useLocalSearchParams();

  return (
    <ThemedView safe>
      <Text style={{ color: "white" }}>{id}</Text>
    </ThemedView>
  );
};

export default ChatByIdScreen;
