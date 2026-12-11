"use client";

import { Select } from "antd";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";

export const PRODUCT_TAG_MAX_LENGTH = 40;

const normalizeTag = (tag: string) => tag.trim().replace(/\s+/g, " ").toLowerCase();
const tagOptions = (tags: string[]) => tags.map((tag) => ({ label: tag, value: tag }));

type Props = {
  id?: string;
  disabled?: boolean;
  revision?: number;
} & (
  | { mode: "filter"; value?: string; onChange: (value?: string) => void }
  | { mode: "add"; value: string[]; onChange: (value: string[]) => void }
  | { mode: "remove"; value: string[]; onChange: (value: string[]) => void; available: string[] }
);

/** Tag entry and exact filtering share the same remote suggestions. */
export default function ProductTags(props: Props) {
  const { id, mode, disabled, revision } = props;
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<{ query: string; revision?: number; tags: string[]; failed: boolean }>();
  const query = normalizeTag(search);
  const canSuggest = mode !== "remove" && !disabled && query.length <= PRODUCT_TAG_MAX_LENGTH;

  useEffect(() => {
    if (!canSuggest) return;
    let current = true;
    const timer = setTimeout(() => {
      api.get<{ tags: string[] }>("/admin/products/tags", { q: query }).then(
        ({ tags }) => { if (current) setResult({ query, revision, tags, failed: false }); },
        () => { if (current) setResult({ query, revision, tags: [], failed: true }); },
      );
    }, query ? 200 : 0);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [canSuggest, query, revision]);

  const suggestions = result?.query === query && result.revision === revision ? result : undefined;
  const remote = {
    disabled,
    options: tagOptions(suggestions?.tags ?? []),
    loading: canSuggest && !suggestions,
    notFoundContent: suggestions?.failed ? "Could not load tags" : "No matching tags",
    showSearch: { searchValue: search, onSearch: setSearch, filterOption: false as const },
  };

  if (props.mode === "filter") {
    return (
      <Select<string>
        {...remote}
        id={id}
        aria-label="Filter by tag"
        allowClear
        placeholder="All tags"
        value={props.value}
        onChange={(value) => {
          props.onChange(value);
          setSearch("");
        }}
        style={{ minWidth: 160 }}
      />
    );
  }

  if (props.mode === "remove") {
    return (
      <Select<string[]>
        id={id}
        aria-label="Tags to remove"
        mode="multiple"
        showSearch
        disabled={disabled}
        placeholder="Choose tags to remove"
        value={props.value}
        onChange={props.onChange}
        options={tagOptions(props.available)}
        style={{ width: "100%" }}
      />
    );
  }

  return (
    <Select<string[]>
      {...remote}
      id={id}
      aria-label="Tags"
      mode="tags"
      tokenSeparators={[","]}
      status={props.value.some((tag) => tag.length > PRODUCT_TAG_MAX_LENGTH) ? "error" : undefined}
      placeholder="Type a tag and press Enter"
      value={props.value}
      onChange={(tags) => {
        props.onChange([...new Set(tags.map(normalizeTag).filter(Boolean))]);
        setSearch("");
      }}
      style={{ width: "100%" }}
    />
  );
}
