import { useThemeColors } from "@/hooks/useThemeColors";
import { View, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ThemedViewProps = ViewProps & {
  safe?: boolean;
};

export function ThemedView({
  safe,
  style,
  className,
  ...otherProps
}: ThemedViewProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      className={`flex-1 ${className ?? ""}`}
      style={[
        {
          flex: 1,
          backgroundColor: colors.background,
          paddingTop: safe ? insets.top : 0,
          paddingBottom: safe ? insets.bottom : 0,
          paddingLeft: safe ? insets.left : 0,
          paddingRight: safe ? insets.right : 0,
        },
        style,
      ]}
      {...otherProps}
    />
  );
}
