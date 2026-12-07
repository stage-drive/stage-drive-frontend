import { useMemo, type CSSProperties } from 'react';
import { Button, Flex, Grid, Segmented, Tag, Typography, theme } from 'antd';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { LESSON_STATUS_COLORS, LESSON_STATUS_LABELS } from '@/modules/practice/constants';
import {
  formatDayLabel,
  formatViewTitle,
  isSameMonth,
  monthGrid,
  shiftCursor,
  weekDays,
  type ScheduleViewMode,
} from '@/modules/schedule/utils/calendarRange';
import { wallClockInTimeZone } from '@/modules/schedule/utils/lessonTime';
import {
  THEORY_FORMAT_COLORS,
  THEORY_FORMAT_LABELS,
  type TheoryLessonFormat,
} from '@/modules/schedule/utils/theoryFormat';
import type { LessonStatus } from '@/store/api/endpoints/lessonsApi';

const { Text } = Typography;

const HOUR_HEIGHT_DESKTOP = 76;
const HOUR_HEIGHT_MOBILE = 52;
const DEFAULT_DURATION_MIN = 90;
const GRID_START_HOUR = 8;
const GRID_END_HOUR = 20;

export interface ScheduleEntry {
  id: string;
  type: 'THEORY' | 'PRACTICE';
  status: LessonStatus;
  title: string;
  meta: string;
  scheduledAt: string;
  durationMin?: number;
  location?: string | null;
  /** Лише для THEORY: очне / очне+стрім (не YouTube — він у матеріалах курсу) */
  format?: TheoryLessonFormat | null;
}

interface ScheduleCalendarProps {
  cursor: string;
  mode: ScheduleViewMode;
  timeZone: string;
  entries: ScheduleEntry[];
  onCursorChange: (cursor: string) => void;
  onModeChange: (mode: ScheduleViewMode) => void;
  onSelect: (id: string) => void;
}

const minutesFromMidnight = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
};

const entryDurationMin = (entry: ScheduleEntry) =>
  entry.durationMin && entry.durationMin > 0 ? entry.durationMin : DEFAULT_DURATION_MIN;

const formatClock = (totalMin: number) => {
  const normalized = ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

const entryTimeRange = (entry: ScheduleEntry, timeZone: string) => {
  const start = minutesFromMidnight(wallClockInTimeZone(entry.scheduledAt, timeZone).time);
  const end = start + entryDurationMin(entry);
  return `${formatClock(start)}–${formatClock(end)}`;
};

const lineStyle = (fontSize: number, color: string, strong = false): CSSProperties => ({
  display: 'block',
  margin: 0,
  padding: 0,
  fontSize,
  lineHeight: 1.25,
  fontWeight: strong ? 600 : 400,
  color,
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  flexShrink: 0,
});

const LessonCard = ({
  entry,
  timeZone,
  onSelect,
  compact,
  dense,
  cardHeight,
}: {
  entry: ScheduleEntry;
  timeZone: string;
  onSelect: (id: string) => void;
  compact?: boolean;
  /** Тиждень на мобільному: мінімум тексту, без горизонтального скролу */
  dense?: boolean;
  cardHeight?: number;
}) => {
  const { token } = theme.useToken();
  const timeRange = entryTimeRange(entry, timeZone);
  const accent = entry.type === 'THEORY' ? token.colorPrimary : token.colorSuccess;
  const typeLabel = entry.type === 'THEORY' ? 'Теорія' : 'Практика';
  const showExtra = !dense && !compact && (cardHeight == null || cardHeight >= 88);
  const showMeta = showExtra && Boolean(entry.meta) && (cardHeight == null || cardHeight >= 108);
  const showLocation =
    showExtra && Boolean(entry.location) && (cardHeight == null || cardHeight >= 128);
  const showTags = !dense && (cardHeight == null || cardHeight >= 56);

  return (
    <button
      type="button"
      onClick={() => onSelect(entry.id)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        gap: dense ? 1 : 3,
        width: '100%',
        height: compact ? undefined : '100%',
        minHeight: 0,
        textAlign: 'left',
        border: `1px solid ${token.colorBorderSecondary}`,
        borderLeft: `3px solid ${accent}`,
        background: token.colorBgElevated,
        borderRadius: dense ? 6 : 10,
        padding: dense ? '3px 4px' : compact ? '6px 8px' : '8px 10px',
        cursor: 'pointer',
        boxShadow: dense ? undefined : token.boxShadowTertiary,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: dense ? 1 : 2,
        }}
      >
        <span style={lineStyle(dense ? 10 : 12, token.colorText, true)}>
          {entry.title || '—'}
        </span>
        <span style={lineStyle(dense ? 9 : 11, token.colorTextSecondary)}>
          {dense || compact ? timeRange : `${typeLabel} · ${timeRange}`}
        </span>
        {showMeta ? (
          <span style={lineStyle(11, token.colorTextSecondary)}>{entry.meta}</span>
        ) : null}
        {showLocation ? (
          <span style={lineStyle(11, token.colorTextSecondary)}>{entry.location}</span>
        ) : null}
      </div>

      {showTags ? (
        <div
          style={{
            display: 'flex',
            gap: 4,
            flexWrap: 'nowrap',
            alignItems: 'center',
            marginTop: 'auto',
            flexShrink: 0,
            overflow: 'hidden',
            maxWidth: '100%',
          }}
        >
          <Tag
            color={LESSON_STATUS_COLORS[entry.status]}
            style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: '18px', flexShrink: 0 }}
          >
            {LESSON_STATUS_LABELS[entry.status]}
          </Tag>
          {entry.type === 'THEORY' && entry.format ? (
            <Tag
              color={THEORY_FORMAT_COLORS[entry.format]}
              style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: '18px', flexShrink: 0 }}
            >
              {THEORY_FORMAT_LABELS[entry.format]}
            </Tag>
          ) : null}
        </div>
      ) : null}
    </button>
  );
};

/** Розкладає заняття в колонки, щоб паралельні слоти не накладались. */
const layoutOverlapping = (
  entries: ScheduleEntry[],
  timeZone: string,
  dayStartMin: number,
  endHour: number,
  hourHeight: number,
  dense: boolean,
) => {
  type Item = {
    entry: ScheduleEntry;
    startMin: number;
    endMin: number;
    top: number;
    height: number;
    column: number;
    columns: number;
  };

  const prepared = entries
    .map((entry) => {
      const startMin = minutesFromMidnight(wallClockInTimeZone(entry.scheduledAt, timeZone).time);
      const duration = entryDurationMin(entry);
      const endMin = startMin + duration;
      const top = ((startMin - dayStartMin) / 60) * hourHeight;
      const height = Math.max((duration / 60) * hourHeight - 2, dense ? 28 : 52);
      return { entry, startMin, endMin, top, height, column: 0, columns: 1 };
    })
    .filter((item) => item.startMin + (item.endMin - item.startMin) > dayStartMin && item.startMin < endHour * 60)
    .sort((left, right) => left.startMin - right.startMin || right.endMin - left.endMin);

  const active: Item[] = [];
  for (const item of prepared) {
    for (let index = active.length - 1; index >= 0; index -= 1) {
      if (active[index].endMin <= item.startMin) active.splice(index, 1);
    }
    const used = new Set(active.map((row) => row.column));
    let column = 0;
    while (used.has(column)) column += 1;
    item.column = column;
    active.push(item);
  }

  for (const item of prepared) {
    const overlapping = prepared.filter(
      (other) => other.startMin < item.endMin && other.endMin > item.startMin,
    );
    item.columns = Math.max(...overlapping.map((row) => row.column)) + 1;
  }

  return prepared;
};

const TimeGrid = ({
  columns,
  byDate,
  timeZone,
  onSelect,
  isMobile,
}: {
  columns: string[];
  byDate: Map<string, ScheduleEntry[]>;
  timeZone: string;
  onSelect: (id: string) => void;
  isMobile: boolean;
}) => {
  const { token } = theme.useToken();
  const dense = isMobile && columns.length > 1;
  const hourHeight = dense ? HOUR_HEIGHT_MOBILE : HOUR_HEIGHT_DESKTOP;
  const timeCol = dense ? 28 : isMobile ? 40 : 56;

  const { startHour, endHour } = useMemo(() => {
    let earliest = GRID_START_HOUR * 60;
    let latest = GRID_END_HOUR * 60;
    for (const list of byDate.values()) {
      for (const entry of list) {
        const start = minutesFromMidnight(wallClockInTimeZone(entry.scheduledAt, timeZone).time);
        const end = start + entryDurationMin(entry);
        earliest = Math.min(earliest, start);
        latest = Math.max(latest, end);
      }
    }
    return {
      startHour: Math.min(GRID_START_HOUR, Math.max(0, Math.floor(earliest / 60))),
      endHour: Math.max(GRID_END_HOUR, Math.min(24, Math.ceil(latest / 60))),
    };
  }, [byDate, timeZone]);

  const hours = useMemo(() => {
    const list: number[] = [];
    for (let hour = startHour; hour < endHour; hour += 1) list.push(hour);
    return list;
  }, [endHour, startHour]);

  const dayStartMin = startHour * 60;
  const totalHeight = hours.length * hourHeight;

  return (
    <div
      style={{
        display: 'grid',
        width: '100%',
        gridTemplateColumns: `${timeCol}px repeat(${columns.length}, minmax(0, 1fr))`,
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: 12,
        overflow: 'hidden',
        background: token.colorBgContainer,
      }}
    >
      <div
        style={{
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          background: token.colorFillAlter,
        }}
      />
      {columns.map((dateKey) => (
        <div
          key={`head-${dateKey}`}
          style={{
            padding: dense ? '6px 2px' : '10px 8px',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            borderLeft: `1px solid ${token.colorBorderSecondary}`,
            background: token.colorFillAlter,
            textAlign: 'center',
            minWidth: 0,
          }}
        >
          <Text
            strong
            style={{
              fontSize: dense ? 10 : isMobile ? 12 : 13,
              display: 'block',
              lineHeight: 1.2,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: dense ? 'normal' : 'nowrap',
            }}
          >
            {formatDayLabel(dateKey, dense)}
          </Text>
        </div>
      ))}

      <div style={{ position: 'relative', height: totalHeight }}>
        {hours.map((hour) => (
          <div
            key={`time-${hour}`}
            style={{
              height: hourHeight,
              padding: dense ? '2px 2px 0 0' : '4px 6px 0 0',
              textAlign: 'right',
              borderTop: hour === startHour ? undefined : `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <Text type="secondary" style={{ fontSize: dense ? 9 : 11 }}>
              {String(hour).padStart(2, '0')}
              {dense ? '' : ':00'}
            </Text>
          </div>
        ))}
      </div>

      {columns.map((dateKey) => {
        const dayEntries = byDate.get(dateKey) ?? [];
        return (
          <div
            key={`day-${dateKey}`}
            style={{
              position: 'relative',
              height: totalHeight,
              borderLeft: `1px solid ${token.colorBorderSecondary}`,
              background: token.colorBgContainer,
              minWidth: 0,
            }}
          >
            {hours.map((hour) => (
              <div
                key={`${dateKey}-${hour}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: (hour - startHour) * hourHeight,
                  height: hourHeight,
                  borderTop:
                    hour === startHour ? undefined : `1px solid ${token.colorBorderSecondary}`,
                }}
              />
            ))}

            {layoutOverlapping(
              dayEntries,
              timeZone,
              dayStartMin,
              endHour,
              hourHeight,
              dense,
            ).map((item) => {
              const gap = dense ? 1 : 4;
              const widthPct = 100 / item.columns;
              return (
                <div
                  key={item.entry.id}
                  style={{
                    position: 'absolute',
                    top: Math.max(item.top, 0) + 1,
                    height: item.height,
                    left: `calc(${item.column * widthPct}% + ${gap}px)`,
                    width: `calc(${widthPct}% - ${gap * 2}px)`,
                    zIndex: 1,
                    minWidth: 0,
                  }}
                >
                  <LessonCard
                    entry={item.entry}
                    timeZone={timeZone}
                    onSelect={onSelect}
                    dense={dense}
                    cardHeight={item.height}
                  />
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

export const ScheduleCalendar = ({
  cursor,
  mode,
  timeZone,
  entries,
  onCursorChange,
  onModeChange,
  onSelect,
}: ScheduleCalendarProps) => {
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  const byDate = useMemo(() => {
    const map = new Map<string, ScheduleEntry[]>();
    for (const entry of entries) {
      const key = wallClockInTimeZone(entry.scheduledAt, timeZone).date;
      map.set(key, [...(map.get(key) ?? []), entry]);
    }
    for (const list of map.values()) {
      list.sort((left, right) => left.scheduledAt.localeCompare(right.scheduledAt));
    }
    return map;
  }, [entries, timeZone]);

  const columns = mode === 'month' ? monthGrid(cursor) : mode === 'week' ? weekDays(cursor) : [cursor];

  return (
    <Flex vertical gap={12} style={{ width: '100%', minWidth: 0 }}>
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Flex align="center" gap={8} wrap>
          <Button icon={<LeftOutlined />} onClick={() => onCursorChange(shiftCursor(cursor, mode, -1))} />
          <Button onClick={() => onCursorChange(wallClockInTimeZone(new Date().toISOString(), timeZone).date)}>
            Сьогодні
          </Button>
          <Button icon={<RightOutlined />} onClick={() => onCursorChange(shiftCursor(cursor, mode, 1))} />
          <Text strong style={{ fontSize: isMobile ? 13 : undefined }}>
            {formatViewTitle(cursor, mode)}
          </Text>
        </Flex>
        <Segmented
          value={mode}
          block={isMobile}
          onChange={(value) => onModeChange(value as ScheduleViewMode)}
          options={[
            { label: 'День', value: 'day' },
            { label: 'Тиждень', value: 'week' },
            { label: 'Місяць', value: 'month' },
          ]}
          style={isMobile ? { width: '100%' } : undefined}
        />
      </Flex>

      {mode === 'month' ? (
        <div
          style={{
            display: 'grid',
            width: '100%',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: isMobile ? 2 : 4,
          }}
        >
          {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((label) => (
            <Text
              key={label}
              type="secondary"
              style={{
                padding: '0 2px',
                fontSize: isMobile ? 10 : undefined,
                textAlign: 'center',
              }}
            >
              {label}
            </Text>
          ))}
          {columns.map((dateKey) => {
            const dayEntries = byDate.get(dateKey) ?? [];
            const inMonth = isSameMonth(dateKey, cursor);
            return (
              <div
                key={dateKey}
                style={{
                  minHeight: isMobile ? 56 : 96,
                  minWidth: 0,
                  padding: isMobile ? 2 : 4,
                  borderRadius: 8,
                  background: inMonth ? token.colorBgContainer : token.colorFillAlter,
                  outline: `1px solid ${token.colorBorderSecondary}`,
                  overflow: 'hidden',
                }}
              >
                <Text type={inMonth ? undefined : 'secondary'} style={{ fontSize: isMobile ? 11 : undefined }}>
                  {Number(dateKey.slice(8))}
                </Text>
                <Flex vertical gap={2} style={{ marginTop: 2 }}>
                  {(isMobile ? dayEntries.slice(0, 1) : dayEntries.slice(0, 2)).map((entry) => (
                    <LessonCard
                      key={entry.id}
                      entry={entry}
                      timeZone={timeZone}
                      onSelect={onSelect}
                      compact
                      dense={isMobile}
                    />
                  ))}
                  {dayEntries.length > (isMobile ? 1 : 2) ? (
                    <Text type="secondary" style={{ fontSize: isMobile ? 10 : 12 }}>
                      +{dayEntries.length - (isMobile ? 1 : 2)}
                    </Text>
                  ) : null}
                </Flex>
              </div>
            );
          })}
        </div>
      ) : (
        <TimeGrid
          columns={columns}
          byDate={byDate}
          timeZone={timeZone}
          onSelect={onSelect}
          isMobile={isMobile}
        />
      )}
    </Flex>
  );
};
