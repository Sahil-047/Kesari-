"use client";

import { RightOutlined } from "@ant-design/icons";
import { Alert, Flex, Skeleton, Typography } from "antd";
import Link from "next/link";
import { useEffect, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import { PAGES, type PageSlug } from "@/lib/cms/sections";
import { api } from "@/lib/api/client";

type Summary = { slug: PageSlug; saved: boolean; sectionCount: number; publishedAt: string | null; hasUnpublishedChanges: boolean };

/** Every CMS page, with its publish state. */
export default function PagesIndex() {
  const [rows, setRows] = useState<Summary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<Summary[]>("/admin/pages").then(setRows, (e) => setError(e instanceof Error ? e.message : "Could not load pages"));
  }, []);

  return (
    <>
      <ScreenHeader title="Pages" description="Each page is built from sections. Add, reorder, hide and edit them, then publish." />
      <ScreenBody>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        <div className="studio-panel">
          {!rows && !error ? (
            <Skeleton active style={{ padding: 16 }} />
          ) : (
            PAGES.map((p) => {
              const s = rows?.find((r) => r.slug === p.slug);
              const state = !s?.publishedAt ? ["Using defaults", "outline"] : s.hasUnpublishedChanges ? ["Unpublished changes", "soft"] : ["Published", "solid"];
              return (
                <Link key={p.slug} href={`/admin/pages/${p.slug}`} className="studio-list-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Typography.Text strong>{p.title}</Typography.Text>
                    <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }}>
                      {p.path ?? "Every page"} · {p.description}
                    </Typography.Text>
                  </div>
                  <Flex align="center" gap={12}>
                    <StatusTag tone={state[1] as "solid"}>{state[0]}</StatusTag>
                    <RightOutlined />
                  </Flex>
                </Link>
              );
            })
          )}
        </div>
      </ScreenBody>
    </>
  );
}
