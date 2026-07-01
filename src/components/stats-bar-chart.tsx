import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formatNumber } from '@/utils/formatters';

export type StatsBarChartPoint = {
  label: string;
  value: number;
};

type StatsBarChartProps = {
  data: StatsBarChartPoint[];
  emptyMessage?: string;
  title: string;
  valueLabel: string;
};

export function StatsBarChart({ data, emptyMessage, title, valueLabel }: StatsBarChartProps) {
  const maxValue = Math.max(...data.map((point) => point.value), 0);

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {valueLabel}
        </ThemedText>
      </View>

      {data.length === 0 || maxValue === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {emptyMessage ?? 'Complete more workouts to see progress charts.'}
        </ThemedText>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chart}>
            {data.map((point, index) => {
              const heightPercent = Math.max(8, (point.value / maxValue) * 100);

              return (
                <View key={`${point.label}-${point.value}-${index}`} style={styles.barGroup}>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, { height: `${heightPercent}%` }]} />
                  </View>
                  <ThemedText type="small" style={styles.valueLabel}>
                    {formatNumber(point.value)}
                  </ThemedText>
                  <ThemedText type="small" style={styles.axisLabel} numberOfLines={2}>
                    {point.label}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.one,
  },
  chart: {
    minHeight: 190,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingRight: Spacing.one,
  },
  barGroup: {
    width: 46,
    alignItems: 'center',
    gap: Spacing.one,
  },
  barTrack: {
    height: 118,
    width: '100%',
    maxWidth: 42,
    justifyContent: 'flex-end',
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: '#1D4ED8',
  },
  valueLabel: {
    color: '#111827',
    textAlign: 'center',
  },
  axisLabel: {
    color: '#6B7280',
    minHeight: 34,
    textAlign: 'center',
  },
});
