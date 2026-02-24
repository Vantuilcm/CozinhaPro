import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import { Text, Divider, Avatar, useTheme as usePaperTheme } from 'react-native-paper';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ThemeToggle';

const CustomDrawerContent = (props) => {
  const { theme } = useTheme();
  const paperTheme = usePaperTheme();

  return (
    <DrawerContentScrollView 
      {...props}
      style={{ backgroundColor: theme.colors.background }}
    >
      <View style={styles.drawerHeader}>
        <Avatar.Text 
          size={60} 
          label="CP" 
          style={styles.avatar}
          color="white"
          backgroundColor={theme.colors.primary}
        />
        <View style={styles.headerTextContainer}>
          <Text style={[styles.appName, { color: theme.colors.primary }]}>Cozinha Pro</Text>
          <Text style={[styles.appSubtitle, { color: theme.colors.text }]}>Controle Inteligente</Text>
        </View>
      </View>
      <Divider style={[styles.divider, { backgroundColor: theme.colors.border }]} />
      <View style={styles.drawerContent}>
        <DrawerItemList {...props} />
      </View>
      <Divider style={[styles.divider, { backgroundColor: theme.colors.border }]} />
      <View style={styles.themeContainer}>
        <ThemeToggle />
      </View>
    </DrawerContentScrollView>
  );
};

const styles = StyleSheet.create({
  drawerHeader: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    marginRight: 15,
  },
  headerTextContainer: {
    flex: 1,
  },
  appName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  appSubtitle: {
    fontSize: 12,
    opacity: 0.8,
  },
  divider: {
    height: 1,
  },
  drawerContent: {
    flex: 1,
    paddingTop: 10,
  },
  themeContainer: {
    padding: 10,
  }
});

export default CustomDrawerContent;