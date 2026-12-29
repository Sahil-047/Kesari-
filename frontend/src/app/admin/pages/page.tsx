"use client";

import { ExportOutlined, LayoutOutlined, RightOutlined } from "@ant-design/icons";
import { Alert, Button } from "antd";
import Link from "next/link";
import { useEffect, useState } from "react";
import ScreenHeader, { ScreenBody } from "@/components/admin/ScreenHeader";
import StatusTag from "@/components/admin/StatusTag";
import { Thumb } from "@/components/admin/studio/MediaField";
import { useMasters, type MediaRef } from "@/lib/admin/catalogue";
import { asContent, pictureOf, type EditorView } from "@/lib/admin/pages";
import { api } from "@/lib/api/client";
import { PAGES, resolveSection } from "@/lib/cms/sections";

/** Every page as a card with its own opening picture, then the settings shared by all pages. */
export default function PagesIndex() {
  const masters = useMasters();
  const [views, setViews] = useState<Record<string, EditorView> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    Promise.all(PAGES.map(async (p) => [p.slug, await api.get<EditorView>(`/admin/pages/${p.slug}`)] as const)).then(
      (all) => current && setViews(Object.fromEntries(all)),
      (e) => current && setError(e instanceof Error ? e.message : "Could not load pages"),
    );
    return () => {
      current = false;
    };
  }, []);

  const cover = (slug: string): MediaRef | undefined => {
    for (const s of asContent(views?.[slug]?.draft)?.sections ?? []) {
      if (!s.enabled) continue;
      const picture = pictureOf(resolveSection(s, (x) => masters?.products.find((p) => p.slug === x)));
      if (picture) return picture;
    }
  };

  const status = (slug: string) => {
    const v = views?.[slug];
    if (!v) return null;
    if (!v.publishedAt || !asContent(v.published)) return <StatusTag tone="outline">Not published</StatusTag>;
    return v.hasUnpublishedChanges ? <StatusTag tone="outline">Unpublished changes</StatusTag> : <StatusTag tone="solid">Published</StatusTag>;
  };

  const shared = PAGES.filter((p) => !p.path);
  return (
    <>
      <ScreenHeader title="Pages" />
      <ScreenBody>
        {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
        <div className="pg-grid">
          {PAGES.filter((p) => p.path).map((p) => (
            <article key={p.slug} className="pg-card">
              {views && masters ? <Thumb media={cover(p.slug)} size={480} /> : <div className="studio-thumb pg-loading" />}
              {status(p.slug)}
              <div className="pg-body">
                <div className="pg-text">
                  <Link href={`/admin/pages/${p.slug}`}>{p.title}</Link>
                  <p>{p.description}</p>
                </div>
                <Button className="pg-view" type="text" icon={<ExportOutlined />} href={p.path!} target="_blank" aria-label={`See ${p.title} on the website`} title="See on the website" />
              </div>
            </article>
          ))}
        </div>
        {shared.map((p) => (
          <article key={p.slug} className="pg-card" data-row>
            <div className="pg-body">
              <LayoutOutlined className="pg-icon" aria-hidden />
              <div className="pg-text">
                <Link href={`/admin/pages/${p.slug}`}>{p.title}</Link>
                <p>{p.description}</p>
              </div>
              {status(p.slug)}
              <RightOutlined aria-hidden />
            </div>
          </article>
        ))}
      </ScreenBody>
    </>
  );
}
