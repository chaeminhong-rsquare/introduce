// 이 페이지는 클라이언트 훅을 포함하는 컴포넌트를 렌더하므로 필요 시 동적 동작을 사용합니다.
// export const dynamic = 'force-dynamic';

export const dynamic = 'force-dynamic';

import React from "react";
import HomeClient from '../components/HomeClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Introduce - 홍재민',
};

// This is a server component that simply renders the client component which
// contains hooks and interactive logic.
export default function Home() {
  return <HomeClient />;
}
