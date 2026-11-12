import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FileCategory, UniversalFileItem } from '../core/file-types';
import { useTheme } from '../theme/ThemeContext';
import { useLayout } from '../theme/useLayout';
import { NATIVE_FORMAT_PALETTE, SPACE } from '../theme/theme';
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
} from '../components/ui/primitives';

type Filter = FileCategory | 'all' | 'starred';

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

interface FilesScreenProps {
  files: UniversalFileItem[];
  layoutMode: 'list' | 'grid';
  onChangeLayout: (m: 'list' | 'grid') => void;
  onOpenFile: (f: UniversalFileItem) => void;
  onMore: (f: UniversalFileItem) => void;
  onToggleStar: (id: string) => void;
  onPickFile: () => void;
}

export const FilesScreen: React.FC<FilesScreenProps> = ({
  files,
  layoutMode,
  onChangeLayout,
  onOpenFile,
  onMore,
  onToggleStar,
  onPickFile,
}) => {
  const theme = useTheme();
  const { isPhone, gutter } = useLayout();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: files.length, starred: 0 };
    files.forEach((f) => {
      c[f.category] = (c[f.category] || 0) + 1;
      if (f.starred) c.starred += 1;
    });
    return c;
  }, [files]);

  const visibleFilters = FILTERS.filter((f) => f.id === 'all' || f.id === 'starred' || counts[f.id]);

  const filtered = files.filter((f) => {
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

  return (
    <View style={{ gap: SPACE.xl }}>
      <PageHeader
        title="Files"
        subtitle={`${files.length} files in your workspace`}
        right={
          isPhone ? null : (
            <Button label="Upload" icon="upload" variant="secondary" size="md" onPress={onPickFile} />
          )
        }
      />

      <View style={{ flexDirection: 'row', gap: SPACE.md, alignItems: 'center' }}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name or type"
          style={{ flex: 1 }}
        />
        <Segmented
          value={layoutMode}
          onChange={onChangeLayout}
          style={{ width: isPhone ? 96 : 200 }}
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

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={query ? 'search' : 'folder'}
            title={query ? 'No matching files' : 'Nothing here yet'}
            message={
              query
                ? `We couldn't find anything for "${query}". Try a different name or filter.`
                : 'Open a file from your device or create a new one to get started.'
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
          minItemWidth={isPhone ? 150 : 200}
          maxColumns={5}
          keyExtractor={(f) => f.id}
          renderItem={(f) => (
            <FileCard file={f} onPress={() => onOpenFile(f)} onMore={() => onMore(f)} />
          )}
        />
      ) : (
        <Card padding={0} style={{ overflow: 'hidden', backgroundColor: theme.card }}>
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
    </View>
  );
};
