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
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Colors, FontFamily, Shadow } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/features/auth/store/authStore';

// ── Drawer items ─────────────────────────────────────────────────────────────

const DRAWER_ITEMS = [
  { icon: 'add-circle-outline', lib: 'Ionicons', label: 'Add Listing', route: '/(host)/add-listing', isAction: false },
  { icon: 'chatbubble-outline', lib: 'Ionicons', label: 'Messages', route: '/(host)/messages', isAction: false },
  { icon: 'alert-circle-outline', lib: 'Ionicons', label: 'Disputes', route: '/(host)/disputes', isAction: false },
  { icon: 'person-outline', lib: 'Ionicons', label: 'Profile', route: '/(host)/profile', isAction: false },
  { icon: 'settings-outline', lib: 'Ionicons', label: 'Settings', route: '/(host)/settings', isAction: false },
  { icon: 'help-circle-outline', lib: 'Ionicons', label: 'Help', route: '/(host)/help', isAction: false },
] as const;

// ── Host Header ───────────────────────────────────────────────────────────────

interface HostHeaderProps {
  title?: string;
  notificationCount?: number;
}

export function HostHeader({ title, notificationCount = 0 }: HostHeaderProps) {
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
    }, 200);
  };

  const userInitial = user?.name?.slice(0, 1).toUpperCase() ?? 'H';
  const displayTitle = title ?? `Hello, ${user?.name?.split(' ')[0] ?? 'Host'} 👋`;

  return (
    <>
      {/* ── Top Bar ── */}
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.bar}>
          {/* Burger */}
          <TouchableOpacity style={styles.iconBtn} onPress={openDrawer} activeOpacity={0.7}>
            <Ionicons name="menu" size={26} color={Colors.textPrimary} />
          </TouchableOpacity>

          {/* Title */}
          <View style={styles.titleWrap}>
            <Text style={styles.title} numberOfLines={1}>{displayTitle}</Text>
          </View>

          {/* Bell */}
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => router.push('/(host)/notifications' as never)}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={24} color={Colors.textPrimary} />
            {notificationCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {notificationCount > 9 ? '9+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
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
        {/* Backdrop */}
        <Pressable style={styles.backdrop} onPress={closeDrawer}>
          <View style={styles.backdropInner} />
        </Pressable>

        {/* Drawer panel */}
        <Animated.View style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}>
          <SafeAreaView style={styles.drawerInner}>
            {/* Drawer header */}
            <View style={styles.drawerHeader}>
              <View style={styles.drawerAvatar}>
                <Text style={styles.drawerAvatarText}>{userInitial}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.drawerName} numberOfLines={1}>{user?.name ?? 'Host'}</Text>
                <Text style={styles.drawerEmail} numberOfLines={1}>{user?.email ?? ''}</Text>
              </View>
              <TouchableOpacity onPress={closeDrawer} style={styles.drawerClose}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Divider */}
            <View style={styles.drawerDivider} />

            {/* Nav items */}
            <ScrollView style={styles.drawerNav} showsVerticalScrollIndicator={false}>
              {DRAWER_ITEMS.map((item) => (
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

            {/* Divider */}
            <View style={styles.drawerDivider} />

            {/* Logout */}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
              <Ionicons name="log-out-outline" size={20} color="#fff" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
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
    paddingHorizontal: 8,
  },
  title: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: Colors.background,
  },
  badgeText: {
    fontSize: 9,
    fontFamily: FontFamily.bold,
    color: '#fff',
  },

  // Backdrop
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  backdropInner: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },

  // Drawer panel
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

  // Drawer header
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

  // Logout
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
