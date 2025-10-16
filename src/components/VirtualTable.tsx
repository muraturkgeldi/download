"use client";
import { FixedSizeList as List } from "react-window";

export default function VirtualTable({ rowHeight=36, height=480, items=[], renderRow }:{
  rowHeight?: number; height?: number; items: any[]; renderRow: (item:any, index:number)=>React.ReactNode;
}){
  return (
    <div className="rounded-2xl border border-white/10 overflow-hidden">
      <List height={height} itemCount={items.length} itemSize={rowHeight} width={"100%"}>
        {({ index, style }) => (
          <div style={style} className="px-2 flex items-center border-b border-white/10">
            {renderRow(items[index], index)}
          </div>
        )}
      </List>
    </div>
  );
}
