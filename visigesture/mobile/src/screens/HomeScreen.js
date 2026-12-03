import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../theme/colors';

export function HomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>COMPANION LEARNING APP</Text>
        </View>

        <Text style={styles.title}>VisiGesture Mobile</Text>
        <Text style={styles.subtitle}>
          Browse ASL alphabet handshapes, review common ASL and ISL signs, and study offline on
          your phone.
        </Text>

        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Web-Only Live Camera Notice</Text>
          <Text style={styles.noticeText}>
            Live webcam hand-pose detection is currently available only in the VisiGesture web app.
            This mobile version is a learning and reference companion.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Quick Navigation</Text>

        <View style={styles.grid}>
          <TouchableOpacity
            style={styles.navCard}
            accessibilityRole="button"
            onPress={() => navigation.navigate('Learn')}
          >
            <Text style={styles.cardHeading}>Learn Signs</Text>
            <Text style={styles.cardBody}>
              Switch between ASL alphabet and common words with step-by-step descriptions.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navCard}
            accessibilityRole="button"
            onPress={() => navigation.navigate('Reference', { initialTab: 'asl' })}
          >
            <Text style={styles.cardHeading}>ASL Reference</Text>
            <Text style={styles.cardBody}>
              Quick guide to common ASL words and which shapes the web classifier supports.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navCard}
            accessibilityRole="button"
            onPress={() => navigation.navigate('Reference', { initialTab: 'isl' })}
          >
            <Text style={styles.cardHeading}>ISL Reference</Text>
            <Text style={styles.cardBody}>
              Visual &amp; text reference list for Indian Sign Language phrases (reference only).
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navCard}
            accessibilityRole="button"
            onPress={() => navigation.navigate('Profile')}
          >
            <Text style={styles.cardHeading}>Demo Profile</Text>
            <Text style={styles.cardBody}>
              View companion app details and scope information.
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgPrimary },
  container: { padding: 20, gap: 16 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
    borderColor: 'rgba(45, 212, 191, 0.4)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { color: COLORS.accentTeal, fontSize: 11, fontWeight: '700' },
  title: { color: COLORS.textPrimary, fontSize: 28, fontWeight: '800' },
  subtitle: { color: COLORS.textSecondary, fontSize: 15, lineHeight: 22 },
  noticeCard: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderColor: 'rgba(251, 191, 36, 0.4)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  noticeTitle: { color: COLORS.accentAmber, fontWeight: '700', marginBottom: 4 },
  noticeText: { color: COLORS.textPrimary, fontSize: 13, lineHeight: 19 },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '700', marginTop: 4 },
  grid: { gap: 12 },
  navCard: {
    backgroundColor: COLORS.bgSurface,
    borderColor: COLORS.borderSubtle,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  cardHeading: { color: COLORS.accentTeal, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  cardBody: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 20 },
});
