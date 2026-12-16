import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { FilesSort } from '../core/persistence';
import { haptic } from '../core/haptics';
import { BottomSheet, SheetAction } from '../components/ui/overlays';
import { FileCategory, UniversalFileItem } from '../core/file-types';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import {
  fontWeightStyle,
  NATIVE_FORMAT_PALETTE,
  RADIUS,
  SPACE,
  TABULAR_NUMS,
  TYPE,
} from '../theme/theme';
import { FileCard, FileRow } from '../components/files/FileItems';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  PageHeader,
  ResponsiveGrid,
  SearchBar,
  Segmented,
  Touchable,
} from '../components/ui/primitives';

export type FilesFilter = FileCategory | 'all' | 'starred';
type Filter = FilesFilter;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'starred', label: 'Starred' },
  { id: 'pdf', label: 'PDF' },
  { id: 'word', label: 'Documents' },
  { id: 'excel', label: 'Sheets' },
  { id: 'pptx', label: 'Slides' },
  { id: 'canva', label: 'Designs' },
  { id: 'archive', label: 'Archives' },
  { id: 'code', label: 'Code' },
];

const SORTS: {
  id: FilesSort;
  label: string;
  desc: string;
  icon: 'clock' | 'type' | 'hard-drive' | 'layers';
}[] = [
  { id: 'recent', label: 'Recent', desc: 'Most recently edited or opened first', icon: 'clock' },
  { id: 'name', label: 'Name', desc: 'Alphabetical, A to Z', icon: 'type' },
  { id: 'size', label: 'Size', desc: 'Largest files first', icon: 'hard-drive' },
  { id: 'type', label: 'Format', desc: 'Grouped by document category', icon: 'layers' },
];

function sortFiles(list: UniversalFileItem[], sort: FilesSort) {
  if (sort === 'recent') return list;
  const copy = [...list];
  const byName = (a: UniversalFileItem, b: UniversalFileItem) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
  if (sort === 'name') copy.sort(byName);
  else if (sort === 'size') copy.sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0));
  else
    copy.sort(
      (a, b) =>
        (NATIVE_FORMAT_PALETTE[a.category]?.label || '').localeCompare(
          NATIVE_FORMAT_PALETTE[b.category]?.label || ''
        ) || byName(a, b)
    );
  return copy;
}

interface FilesScreenProps {
  files: UniversalFileItem[];
  layoutMode: 'list' | 'grid';
  onChangeLayout: (m: 'list' | 'grid') => void;
  sort: FilesSort;
  onChangeSort: (s: FilesSort) => void;
  onOpenFile: (f: UniversalFileItem) => void;
  onMore: (f: UniversalFileItem) => void;
  onToggleStar: (id: string) => void;
  onPickFile: () => void;
  initialFilter?: FilesFilter;
  focusSearch?: boolean;
}

export const FilesScreen: React.FC<FilesScreenProps> = ({
  files,
  layoutMode,
  onChangeLayout,
  sort,
  onChangeSort,
  onOpenFile,
  onMore,
  onToggleStar,
  onPickFile,
  initialFilter = 'all',
  focusSearch,
}) => {
  const theme = useTheme();
  const { isPhone, isCompact, gutter } = useLayout();
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [query, setQuery] = useState('');
  const [sortOpen, setSortOpen] = useState(false);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: files.length, starred: 0 };
    files.forEach((f) => {
      c[f.category] = (c[f.category] || 0) + 1;
      if (f.starred) c.starred += 1;
    });
    return c;
  }, [files]);

  const visibleFilters = FILTERS.filter(
    (f) => f.id === 'all' || f.id === 'starred' || counts[f.id]
  );

  const filteredUnsorted = files.filter((f) => {
    const matchCat =
      filter === 'all' ? true : filter === 'starred' ? f.starred : f.category === filter;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.extension.toLowerCase().includes(q) ||
      f.subtitle.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });
  const filtered = sortFiles(filteredUnsorted, sort);
  const sortLabel = SORTS.find((x) => x.id === sort)?.label || 'Recent';

  return (
    <View style={{ gap: SPACE.lg + 2 }}>
      <PageHeader
        title="Library"
        subtitle={`${files.length} on-device documents`}
        right={
          <Button
            label={isCompact ? 'Open' : 'Open file'}
            icon="folder-plus"
            variant="secondary"
            size="sm"
            onPress={onPickFile}
          />
        }
      />

      <View style={{ flexDirection: 'row', gap: SPACE.sm, alignItems: 'center' }}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Find by name or format…"
          autoFocus={focusSearch}
          style={{ flex: 1, minWidth: 0 }}
        />
        <Segmented
          value={layoutMode}
          onChange={onChangeLayout}
          style={{ width: isCompact ? 80 : isPhone ? 90 : 176, flexShrink: 0 }}
          options={
            isPhone
              ? [
                  { value: 'list', label: '', icon: 'list' },
                  { value: 'grid', label: '', icon: 'grid' },
                ]
              : [
                  { value: 'list', label: 'List', icon: 'list' },
                  { value: 'grid', label: 'Grid', icon: 'grid' },
                ]
          }
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -gutter, flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: gutter, gap: SPACE.sm }}
      >
        {visibleFilters.map((f) => (
          <Chip
            key={f.id}
            label={f.label}
            count={counts[f.id] || 0}
            selected={filter === f.id}
            onPress={() => setFilter(f.id)}
            dotColor={
              f.id !== 'all' && f.id !== 'starred'
                ? NATIVE_FORMAT_PALETTE[f.id as FileCategory].solidHex
                : undefined
            }
            icon={f.id === 'starred' ? 'star' : undefined}
          />
        ))}
      </ScrollView>

      {/* Result count + sort */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={[TYPE.caption, TABULAR_NUMS, { color: theme.muted }]}>
          Showing {filtered.length} {filtered.length === 1 ? 'document' : 'documents'}
        </Text>
        <Touchable
          onPress={() => {
            haptic('tap');
            setSortOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${sortLabel}`}
          hitSlop={8}
          style={{
            height: 36,
            paddingHorizontal: 13,
            borderRadius: RADIUS.pill,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: theme.card,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          <Feather name="arrow-up-down" size={13} color={theme.subtext} />
          <Text
            style={[
              fontWeightStyle('600'),
              { fontSize: 12.5, color: theme.text },
            ]}
          >
            {sortLabel}
          </Text>
          <Feather name="chevron-down" size={13} color={theme.muted} />
        </Touchable>
      </View>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={query ? 'search' : 'folder'}
            title={query ? 'No matching documents' : 'No files in this view'}
            message={
              query
                ? `Nothing matched "${query}". Try another keyword or switch category.`
                : 'Import a document from your phone or scan a page to get started.'
            }
            action={
              query ? (
                <Button label="Clear search" variant="soft" onPress={() => setQuery('')} />
              ) : (
                <Button label="Open a file" icon="folder-plus" onPress={onPickFile} />
              )
            }
          />
        </Card>
      ) : layoutMode === 'grid' ? (
        <ResponsiveGrid
          data={filtered}
          minItemWidth={isCompact ? 142 : isPhone ? 156 : 196}
          maxColumns={5}
          keyExtractor={(f) => f.id}
          renderItem={(f, _idx, itemW) => (
            <FileCard
              file={f}
              width={itemW}
              onPress={() => onOpenFile(f)}
              onMore={() => onMore(f)}
            />
          )}
        />
      ) : (
        <Card padding={0} style={{ overflow: 'hidden' }}>
          {filtered.map((f, i) => (
            <FileRow
              key={f.id}
              file={f}
              onPress={() => onOpenFile(f)}
              onMore={() => onMore(f)}
              onToggleStar={isPhone ? undefined : () => onToggleStar(f.id)}
              divider={i < filtered.length - 1}
            />
          ))}
        </Card>
      )}

      <BottomSheet visible={sortOpen} onClose={() => setSortOpen(false)} title="Sort library">
        {SORTS.map((o) => {
          const active = o.id === sort;
          return (
            <SheetAction
              key={o.id}
              icon={o.icon}
              label={o.label}
              description={o.desc}
              tint={active ? theme.accentText : undefined}
              tintBg={active ? theme.accentSoft : undefined}
              trailing={
                active ? <Feather name="check" size={19} color={theme.accentText} /> : undefined
              }
              onPress={() => {
                haptic('select');
                onChangeSort(o.id);
                setSortOpen(false);
              }}
            />
          );
        })}
      </BottomSheet>
    </View>
  );
};
