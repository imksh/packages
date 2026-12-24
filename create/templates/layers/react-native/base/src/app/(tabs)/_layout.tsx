import { Tabs } from "expo-router";
import { useColorScheme } from "nativewind";
import { Colors } from "../../constants/Colors";
import CustomTabBar from "../../components/ui/CustomTabBar";
import { useAuthStore } from "../../store/useAuthStore";

const TabLayout = () => {
  const { colorScheme } = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const { user, isCheckingAuth } = useAuthStore();

  if (!isCheckingAuth && !user) {
    return null;
  }

  return (
    <Tabs
      tabBar={(props) => (
        <CustomTabBar
          {...props}
          showCenterButton={false}
          onCenterButtonPress={() => {}}
          profileUrl={user?.avatar?.url ?? null}
        />
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.base100 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="search" options={{ title: "Search" }} />
      <Tabs.Screen name="dashboard" options={{ title: "Dashboard" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
};

export default TabLayout;
