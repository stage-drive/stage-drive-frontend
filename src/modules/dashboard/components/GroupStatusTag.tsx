import { Tag } from 'antd';
import { GROUP_STATUS_COLORS, GROUP_STATUS_LABELS } from '@/modules/groups/constants';
import type { TrainingGroupStatus } from '@/store/api/endpoints/groupsApi';

interface GroupStatusTagProps {
  status: TrainingGroupStatus;
}

export const GroupStatusTag = ({ status }: GroupStatusTagProps) => (
  <Tag color={GROUP_STATUS_COLORS[status]}>{GROUP_STATUS_LABELS[status]}</Tag>
);
