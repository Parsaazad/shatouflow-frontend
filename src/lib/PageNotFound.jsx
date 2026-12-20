import { useLocation, Link } from 'react-router-dom';

export default function PageNotFound() {
  const location = useLocation();
  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-6 bg-background" dir="rtl">
      <div className="max-w-md w-full text-center space-y-5">
        <h1 className="text-7xl font-light text-muted-foreground">۴۰۴</h1>
        <h2 className="text-2xl font-medium">صفحه پیدا نشد</h2>
        <p className="text-muted-foreground leading-relaxed">
          مسیر <span className="font-medium text-foreground">{location.pathname}</span> در شاتوفلو وجود ندارد.
        </p>
        <Link to="/" className="inline-flex min-h-11 items-center px-4 rounded-xl bg-primary text-primary-foreground">
          بازگشت به خانه
        </Link>
      </div>
    </div>
  );
}
