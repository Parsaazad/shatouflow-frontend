import React from "react";

export function CardSkeleton({ lines = 3 }) {
  return (
    <div className="bg-card text-card-foreground rounded-2xl border border-border/60 p-4 mb-3 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1">
          <div className="skeleton h-4 w-3/4 mb-2" />
          {lines > 1 && <div className="skeleton h-3 w-1/2" />}
        </div>
        <div className="skeleton h-5 w-16 rounded-full" />
      </div>
      <div className="flex gap-2 mb-3">
        <div className="skeleton h-5 w-16 rounded-md" />
        <div className="skeleton h-5 w-20 rounded-md" />
      </div>
      <div className="flex justify-between items-center">
        <div className="flex gap-3">
          <div className="skeleton h-3 w-12" />
          <div className="skeleton h-3 w-12" />
        </div>
        <div className="skeleton h-7 w-16 rounded-lg" />
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 4 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </>
  );
}

export function UserCardSkeleton() {
  return (
    <div className="flex items-center gap-3 bg-card text-card-foreground rounded-2xl border border-border/60 p-3 mb-2 shadow-sm">
      <div className="skeleton w-11 h-11 rounded-full shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="skeleton h-4 w-24 mb-2" />
        <div className="skeleton h-3 w-16" />
      </div>
      <div className="skeleton h-8 w-20 rounded-lg" />
    </div>
  );
}