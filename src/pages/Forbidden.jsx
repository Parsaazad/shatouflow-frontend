import React from "react";
import { Link } from "react-router-dom";

export default function Forbidden() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-background" dir="rtl">
      <div className="max-w-md text-center space-y-4">
        <p className="text-6xl font-light text-muted-foreground">۴۰۳</p>
        <h1 className="text-xl font-semibold">دسترسی مجاز نیست</h1>
        <p className="text-muted-foreground">این صفحه برای نقش شما در دسترس نیست.</p>
        <Link to="/" className="inline-flex min-h-11 items-center px-4 rounded-xl bg-primary text-primary-foreground">بازگشت به خانه</Link>
      </div>
    </div>
  );
}
