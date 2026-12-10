import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { AskAiOverlay } from '@/components/features/AskAiOverlay';
import { TabBar, type TabKey } from '@/components/ui/TabBar';

function routeNameToTabKey(routeName: string | undefined): TabKey {
  switch (routeName) {
    case 'search':
      return 'search';
    case 'categories':
      return 'categories';
    case 'news':
      return 'news';
    case 'contacts':
      return 'contacts';
    case 'saved':
      return 'saved';
    case 'more':
      return 'more';
    case 'index':
    default:
      return 'home';
  }
}

function tabKeyToRouteName(key: TabKey): string {
  switch (key) {
    case 'search':
      return 'search';
    case 'categories':
      return 'categories';
    case 'news':
      return 'news';
    case 'contacts':
      return 'contacts';
    case 'saved':
      return 'saved';
    case 'more':
      return 'more';
    case 'home':
    default:
      return 'index';
  }
}

export default function TabsLayout() {
  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{ headerShown: false, animation: 'none' }}
        tabBar={({ state, navigateToTab }) => {
          const currentRoute = state.routes.at(state.index)?.name;
          const activeTab = routeNameToTabKey(currentRoute);

          return (
            <TabBar
              activeTab={activeTab}
              onSelectTab={(tab) => {
                const targetName = tabKeyToRouteName(tab);
                const targetRoute = state.routes.find((route) => route.name === targetName);
                if (targetRoute) {
                  navigateToTab(targetRoute.key);
                }
              }}
            />
          );
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="search" />
        <Tabs.Screen name="categories" />
        <Tabs.Screen name="news" />
        <Tabs.Screen name="contacts" />
        <Tabs.Screen name="saved" />
        <Tabs.Screen name="more" />
      </Tabs>
      <AskAiOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
