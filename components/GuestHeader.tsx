import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  Pressable,
  StyleSheet,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontFamily, Shadow } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/features/auth/store/authStore';

const LOGGED_IN_ITEMS = [
  { icon: 'alert-circle-outline', label: 'Disputes', route: '/(guest)/disputes' },
  { icon: 'person-outline', label: 'Profile', route: '/(guest)/profile' },
  { icon: 'settings-outline', label: 'Settings', route: '/(guest)/settings' },
  { icon: 'help-circle-outline', label: 'Help', route: '/(guest)/help' },
] as const;

const LOGGED_OUT_ITEMS = [
  { icon: 'log-in-outline', label: 'Login', route: '/(auth)/login' },
  { icon: 'person-add-outline', label: 'Register', route: '/(auth)/register' },
  { icon: 'help-circle-outline', label: 'Help', route: '/(guest)/help' },
] as const;

export function GuestHeader() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const slideAnim = React.useRef(new Animated.Value(-320)).current;

  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.spring(slideAnim, {
      toValue: 0,
      useNativeDriver: true,
      damping: 20,
      stiffness: 200,
    }).start();
  };

  const closeDrawer = () => {
    Animated.spring(slideAnim, {
      toValue: -320,
      useNativeDriver: true,
      damping: 20,
      stiffness: 200,
    }).start(() => setDrawerOpen(false));
  };

  const handleDrawerItem = (route: string) => {
    closeDrawer();
    setTimeout(() => {
      router.push(route as never);
    }, 200);
  };

  const handleLogout = () => {
    closeDrawer();
    setTimeout(() => {
      logout();
      router.replace('/(guest)' as never);
    }, 200);
  };

  const userInitial = user?.name?.slice(0, 1).toUpperCase() ?? 'G';

  return (
    <>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.bar}>
          {/* Burger */}
          <TouchableOpacity style={styles.iconBtn} onPress={openDrawer} activeOpacity={0.7}>
            <Ionicons name="menu" size={26} color={Colors.textPrimary} />
          </TouchableOpacity>

          {/* Search */}
          <View style={styles.titleWrap} />

          {/* Right Actions */}
          <View style={styles.rightActions}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => router.push('/(guest)/search' as never)}
              activeOpacity={0.7}
            >
              <Ionicons name="search" size={24} color={Colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => console.log('notifications')}
              activeOpacity={0.7}
            >
              <Ionicons name="notifications-outline" size={24} color={Colors.textPrimary} />
              <View style={styles.badge} />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* ── Drawer Modal ── */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="none"
        onRequestClose={closeDrawer}
        statusBarTranslucent
      >
        <Pressable style={styles.backdrop} onPress={closeDrawer}>
          <View style={styles.backdropInner} />
        </Pressable>

        <Animated.View style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}>
          <SafeAreaView style={styles.drawerInner}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerAvatar}>
                <Text style={styles.drawerAvatarText}>{userInitial}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.drawerName} numberOfLines={1}>{user?.name ?? 'Guest'}</Text>
                <Text style={styles.drawerEmail} numberOfLines={1}>{user?.email ?? ''}</Text>
              </View>
              <TouchableOpacity onPress={closeDrawer} style={styles.drawerClose}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.drawerDivider} />

            <ScrollView style={styles.drawerNav} showsVerticalScrollIndicator={false}>
              {(user ? LOGGED_IN_ITEMS : LOGGED_OUT_ITEMS).map((item) => (
                <TouchableOpacity
                  key={item.label}
                  style={styles.drawerItem}
                  onPress={() => handleDrawerItem(item.route)}
                  activeOpacity={0.7}
                >
                  <View style={styles.drawerItemIcon}>
                    <Ionicons name={item.icon as any} size={20} color={Colors.primary} />
                  </View>
                  <Text style={styles.drawerItemLabel}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            {user && (
              <>
                <View style={styles.drawerDivider} />
                <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
                  <Ionicons name="log-out-outline" size={20} color="#fff" />
                  <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
              </>
            )}
          </SafeAreaView>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadow.sm,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    gap: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  titleWrap: {
    flex: 1,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    backgroundColor: Colors.primary,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  backdropInner: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 300,
    backgroundColor: Colors.background,
    ...Shadow.lg,
  },
  drawerInner: {
    flex: 1,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  drawerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  drawerAvatarText: {
    fontSize: 20,
    fontFamily: FontFamily.bold,
    color: '#fff',
  },
  drawerName: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
  },
  drawerEmail: {
    fontSize: 12,
    fontFamily: FontFamily.sans,
    color: Colors.textMuted,
    marginTop: 2,
  },
  drawerClose: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginHorizontal: 20,
    marginVertical: 4,
  },
  drawerNav: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 2,
  },
  drawerItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  drawerItemLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: FontFamily.medium,
    color: Colors.textPrimary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 16,
    marginTop: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    ...Shadow.md,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: '#fff',
  },
});
