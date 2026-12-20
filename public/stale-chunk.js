try {
  const key = "optiflow-stale-chunk";
  if (!sessionStorage.getItem(key)) {
    sessionStorage.setItem(key, "1");
    location.reload();
  }
} catch {
  location.reload();
}
export default {};
