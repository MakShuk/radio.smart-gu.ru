'use client';

import React, { useState } from 'react';
import { StyleProvider, createCache, extractStyle } from '@ant-design/cssinjs';
import { ConfigProvider } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import { useServerInsertedHTML } from 'next/navigation';

export default function AntdProvider({ children }: { children: React.ReactNode }) {
  const [styleCache] = useState(() => createCache());

  useServerInsertedHTML(() => (
    <style id="antd-css" dangerouslySetInnerHTML={{ __html: extractStyle(styleCache, true) }} />
  ));

  return (
    <StyleProvider cache={styleCache} hashPriority="high">
      <ConfigProvider locale={ruRU}>
        {children}
      </ConfigProvider>
    </StyleProvider>
  );
}



