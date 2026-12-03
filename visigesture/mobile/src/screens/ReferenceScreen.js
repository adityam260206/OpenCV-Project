import { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ASL_WORDS, ISL_REFERENCE } from '../data/signs';
import { COLORS } from '../theme/colors';

export function ReferenceScreen({ route }) {
  const [tab, setTab] = useState(route?.params?.initialTab === 'isl' ? 'isl' : 'asl');

  useEffect(() => {
    if (route?.params?.initialTab === 'isl' || route?.params?.initialTab === 'asl') {
      setTab(route.params.initialTab);
    }
  }, [route?.params?.initialTab]);

  const list = tab === 'asl' ? ASL_WORDS : ISL_REFERENCE;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Sign Reference</Text>

        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'asl' && styles.tabBtnActive]}
            onPress={() => setTab('asl')}
          >
            <Text style={[styles.tabText, tab === 'asl' && styles.tabTextActive]}>
              ASL Words
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, tab === 'isl' && styles.tabBtnActive]}
            onPress={() => setTab('isl')}
          >
            <Text style={[styles.tabText, tab === 'isl' && styles.tabTextActive]}>
              ISL Reference
            </Text>
          </TouchableOpacity>
        </View>

        {tab === 'isl' && (
          <View style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>Visual &amp; Text Reference Only</Text>
            <Text style={styles.noticeText}>
              Indian Sign Language (ISL) entries are provided as an educational reference only. No
              ISL camera recognition model exists in VisiGesture.
            </Text>
          </View>
        )}

        <View style={styles.list}>
          {list.map((entry) => (
            <View key={entry.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{entry.name}</Text>
                {tab === 'asl' ? (
                  <Text style={styles.cardBadge}>
                    {entry.webClassifierSupported ? 'Web Classifier Supported' : 'Reference Only'}
                  </Text>
                ) : (
                  <Text style={styles.cardBadge}>ISL Visual Reference</Text>
                )}
              </View>
              <Text style={styles.cardBody}>{entry.description}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgPrimary },
  container: { padding: 20, gap: 14 },
  title: { color: COLORS.textPrimary, fontSize: 24, fontWeight: '800' },
  tabsRow: { flexDirection: 'row', gap: 10 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgSurface,
    alignItems: 'center',
  },
  tabBtnActive: {
    borderColor: COLORS.accentIndigo,
    backgroundColor: 'rgba(129, 140, 248, 0.16)',
  },
  tabText: { color: COLORS.textSecondary, fontWeight: '600' },
  tabTextActive: { color: COLORS.accentIndigo },
  noticeCard: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    borderColor: 'rgba(251, 191, 36, 0.4)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  noticeTitle: { color: COLORS.accentAmber, fontWeight: '700', marginBottom: 4 },
  noticeText: { color: COLORS.textPrimary, fontSize: 13, lineHeight: 19 },
  list: { gap: 12 },
  card: {
    backgroundColor: COLORS.bgSurface,
    borderColor: COLORS.borderSubtle,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: { color: COLORS.accentTeal, fontSize: 16, fontWeight: '700' },
  cardBadge: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  cardBody: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 20 },
});
