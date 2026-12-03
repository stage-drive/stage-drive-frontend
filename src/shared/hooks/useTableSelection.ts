import { useState, type Key } from 'react';

export const useTableSelection = () => {
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([]);

  return {
    selectedRowKeys,
    rowSelection: {
      selectedRowKeys,
      onChange: setSelectedRowKeys,
    },
    clearSelection: () => setSelectedRowKeys([]),
  };
};

export const DEFAULT_TABLE_PAGE_SIZE = 20;
