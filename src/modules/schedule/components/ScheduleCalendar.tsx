import { Button, Flex, Grid, Segmented, Tag, Typography } from 'antd';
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

export interface ScheduleEntry {
  id: string;
  type: 'THEORY' | 'PRACTICE';
  status: LessonStatus;
  title: string;
  meta: string;
  scheduledAt: string;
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

const entryTime = (entry: ScheduleEntry, timeZone: string) =>
  wallClockInTimeZone(entry.scheduledAt, timeZone).time;

const LessonChip = ({
  entry,
  timeZone,
  onSelect,
}: {
  entry: ScheduleEntry;
  timeZone: string;
  onSelect: (id: string) => void;
}) => (
  <button
    type="button"
    onClick={() => onSelect(entry.id)}
    style={{
      display: 'block',
      width: '100%',
      textAlign: 'left',
      border: 'none',
      borderLeft: `3px solid ${entry.type === 'THEORY' ? '#1677ff' : '#52c41a'}`,
      background: '#fafafa',
      borderRadius: 6,
      padding: '4px 6px',
      cursor: 'pointer',
    }}
  >
    <Text strong style={{ display: 'block', fontSize: 12 }}>
      {entryTime(entry, timeZone)} {entry.title}
    </Text>
    <Flex gap={4} wrap align="center">
      <Text type="secondary" style={{ fontSize: 12 }}>
        {entry.type === 'THEORY' ? 'Теорія' : 'Практика'} · {LESSON_STATUS_LABELS[entry.status]}
      </Text>
      {entry.type === 'THEORY' && entry.format ? (
        <Tag
          color={THEORY_FORMAT_COLORS[entry.format]}
          style={{ marginInlineEnd: 0, fontSize: 11, lineHeight: '18px' }}
        >
          {THEORY_FORMAT_LABELS[entry.format]}
        </Tag>
      ) : null}
    </Flex>
  </button>
);

export const ScheduleCalendar = ({
  cursor,
  mode,
  timeZone,
  entries,
  onCursorChange,
  onModeChange,
  onSelect,
}: ScheduleCalendarProps) => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const byDate = new Map<string, ScheduleEntry[]>();
  for (const entry of entries) {
    const key = wallClockInTimeZone(entry.scheduledAt, timeZone).date;
    byDate.set(key, [...(byDate.get(key) ?? []), entry]);
  }
  for (const list of byDate.values()) {
    list.sort((left, right) => left.scheduledAt.localeCompare(right.scheduledAt));
  }

  const columns = mode === 'month' ? monthGrid(cursor) : mode === 'week' ? weekDays(cursor) : [cursor];

  return (
    <Flex vertical gap={12}>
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
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile
                ? 'repeat(7, minmax(72px, 1fr))'
                : 'repeat(7, minmax(0, 1fr))',
              gap: 4,
              minWidth: isMobile ? 520 : undefined,
            }}
          >
            {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((label) => (
              <Text key={label} type="secondary" style={{ padding: '0 4px', fontSize: isMobile ? 11 : undefined }}>
                {label}
              </Text>
            ))}
            {columns.map((dateKey) => {
              const dayEntries = byDate.get(dateKey) ?? [];
              return (
                <div
                  key={dateKey}
                  style={{
                    minHeight: isMobile ? 64 : 88,
                    padding: 4,
                    borderRadius: 8,
                    background: isSameMonth(dateKey, cursor) ? '#fff' : '#f5f5f5',
                    outline: '1px solid #f0f0f0',
                  }}
                >
                  <Text
                    type={isSameMonth(dateKey, cursor) ? undefined : 'secondary'}
                    style={{ fontSize: isMobile ? 12 : undefined }}
                  >
                    {Number(dateKey.slice(8))}
                  </Text>
                  <Flex vertical gap={4}>
                    {(isMobile ? dayEntries.slice(0, 1) : dayEntries.slice(0, 2)).map((entry) => (
                      <LessonChip key={entry.id} entry={entry} timeZone={timeZone} onSelect={onSelect} />
                    ))}
                    {dayEntries.length > (isMobile ? 1 : 2) ? (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        Ще {dayEntries.length - (isMobile ? 1 : 2)}
                      </Text>
                    ) : null}
                  </Flex>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ overflowX: mode === 'week' ? 'auto' : undefined, WebkitOverflowScrolling: 'touch' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                mode === 'week'
                  ? isMobile
                    ? 'repeat(7, minmax(140px, 1fr))'
                    : 'repeat(7, minmax(0, 1fr))'
                  : '1fr',
              gap: 8,
              minWidth: mode === 'week' && isMobile ? 980 : undefined,
            }}
          >
            {columns.map((dateKey) => (
              <Flex key={dateKey} vertical gap={8}>
                <Text strong>{formatDayLabel(dateKey)}</Text>
                {(byDate.get(dateKey) ?? []).length === 0 ? (
                  <Text type="secondary">Немає занять</Text>
                ) : (
                  (byDate.get(dateKey) ?? []).map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        outline: `1px solid ${
                          LESSON_STATUS_COLORS[entry.status] === 'default' ? '#d9d9d9' : 'transparent'
                        }`,
                      }}
                    >
                      <LessonChip entry={entry} timeZone={timeZone} onSelect={onSelect} />
                      <Text type="secondary" style={{ fontSize: 12, paddingLeft: 8 }}>
                        {entry.meta}
                      </Text>
                    </div>
                  ))
                )}
              </Flex>
            ))}
          </div>
        </div>
      )}
    </Flex>
  );
};
