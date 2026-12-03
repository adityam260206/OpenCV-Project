import { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ASL_ALPHABET, ASL_WORDS } from '../data/signs';
import { COLORS } from '../theme/colors';

export function LearnScreen() {
  const [category, setCategory] = useState('alphabet');
  const [selectedItem, setSelectedItem] = useState(ASL_ALPHABET[0]);

  const items = category === 'alphabet' ? ASL_ALPHABET : ASL_WORDS;

  const handleCategorySwitch = (nextCategory) => {
    setCategory(nextCategory);
    setSelectedItem(nextCategory === 'alphabet' ? ASL_ALPHABET[0] : ASL_WORDS[0]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Learn ASL Signs</Text>
        <Text style={styles.subtitle}>
          Tap any sign to view instructions. No live mobile camera detection is included in this
          version.
        </Text>

        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[styles.tabBtn, category === 'alphabet' && styles.tabBtnActive]}
            onPress={() => handleCategorySwitch('alphabet')}
          >
            <Text style={[styles.tabText, category === 'alphabet' && styles.tabTextActive]}>
              Alphabet (A–Z)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, category === 'words' && styles.tabBtnActive]}
            onPress={() => handleCategorySwitch('words')}
          >
            <Text style={[styles.tabText, category === 'words' && styles.tabTextActive]}>
              Common Words
            </Text>
          </TouchableOpacity>
        </View>

        {selectedItem && (
          <View style={styles.detailCard}>
            <View style={styles.detailHeader}>
              <Text style={styles.detailTitle}>{selectedItem.name}</Text>
              <View
                style={[
                  styles.supportBadge,
                  selectedItem.webClassifierSupported ? styles.supportBadgeYes : null,
                ]}
              >
                <Text
                  style={[
                    styles.supportBadgeText,
                    selectedItem.webClassifierSupported ? styles.supportBadgeTextYes : null,
                  ]}
                >
                  {selectedItem.webClassifierSupported
                    ? 'Web Camera Supported'
                    : 'Reference Only'}
                </Text>
              </View>
            </View>
            <Text style={styles.detailBody}>{selectedItem.description}</Text>
          </View>
        )}

        <View style={styles.listGrid}>
          {items.map((item) => {
            const isSelected = selectedItem?.id === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.itemCard, isSelected && styles.itemCardActive]}
                onPress={() => setSelectedItem(item)}
              >
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemTag}>
                  {item.webClassifierSupported ? 'Web Detectable' : 'Reference'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgPrimary },
  container: { padding: 20, gap: 14 },
  title: { color: COLORS.textPrimary, fontSize: 24, fontWeight: '800' },
  subtitle: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 20 },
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
    borderColor: COLORS.accentTeal,
    backgroundColor: 'rgba(45, 212, 191, 0.15)',
  },
  tabText: { color: COLORS.textSecondary, fontWeight: '600' },
  tabTextActive: { color: COLORS.accentTeal },
  detailCard: {
    backgroundColor: COLORS.bgElevated,
    borderColor: COLORS.accentTeal,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  detailTitle: { color: COLORS.accentTeal, fontSize: 20, fontWeight: '800' },
  detailBody: { color: COLORS.textPrimary, fontSize: 14, lineHeight: 20 },
  supportBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.bgSurface,
  },
  supportBadgeYes: {
    borderColor: 'rgba(45, 212, 191, 0.4)',
    backgroundColor: 'rgba(45, 212, 191, 0.14)',
  },
  supportBadgeText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  supportBadgeTextYes: { color: COLORS.accentTeal },
  listGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  itemCard: {
    width: '48%',
    backgroundColor: COLORS.bgSurface,
    borderColor: COLORS.borderSubtle,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  itemCardActive: { borderColor: COLORS.accentTeal },
  itemName: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700' },
  itemTag: { color: COLORS.textSecondary, fontSize: 12 },
});
