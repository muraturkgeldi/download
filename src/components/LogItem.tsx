"use client";
import React from "react";
import dayjs from "dayjs";

interface Props {
  entry: {
    id: string;
    action: string;
    details: any;
    userId: string;
    timestamp: any;
  };
}

export default function LogItem({ entry }: Props) {
  const time = entry.timestamp && entry.timestamp.toDate ? dayjs(entry.timestamp.toDate()).format("YYYY-MM-DD HH:mm:ss") : entry.timestamp?.toString?.() || "";

  return (
    <div className="p-2 border-b border-gray-700 flex gap-3 items-start">
      <div className="w-36 text-xs text-gray-300">{time}</div>
      <div className="flex-1">
        <div className="text-sm font-medium text-white">{entry.action}</div>
        <pre className="text-xs text-gray-300 mt-1 max-h-20 overflow-auto whitespace-pre-wrap">{JSON.stringify(entry.details || {}, null, 2)}</pre>
      </div>
      <div className="w-28 text-xs text-gray-400 text-right">{entry.userId}</div>
    </div>
  );
}
