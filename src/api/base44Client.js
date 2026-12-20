const API_BASE = import.meta.env.VITE_API_URL || "";
const TIMEOUT_MS = 25000;

async function request(path, { method = "POST", body, query, signal, timeout = TIMEOUT_MS } = {}) {
  const url = new URL(API_BASE + path, window.location.origin);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v != null && v !== "") url.searchParams.set(k, v);
    });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  if (signal) {
    signal.addEventListener("abort", () => controller.abort());
  }
  try {
    const res = await fetch(url.toString(), {
      method,
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
      body: method === "GET" ? undefined : JSON.stringify(body || {}),
      signal: controller.signal,
    });
    let json = {};
    try {
      json = await res.json();
    } catch {
      json = { error: "پاسخ نامعتبر از سرور" };
    }
    return { data: json, status: res.status, ok: res.ok };
  } catch (err) {
    if (err.name === "AbortError") {
      return { data: { error: "زمان درخواست به پایان رسید" }, status: 0, ok: false };
    }
    return { data: { error: "خطای شبکه. اتصال خود را بررسی کنید." }, status: 0, ok: false };
  } finally {
    clearTimeout(timer);
  }
}

const ENTITY_NAMES = [
  "Task", "TaskTemplate", "ActivityLog", "PauseLog", "Notification", "WeeklySummary",
  "Employee", "Conversation", "Message", "GeneratedReport", "Folder", "AuditLog",
  "TaskCollaborator", "TaskFile", "TaskStage", "TaskReadState", "DailyWorkReport",
  "QuickWork", "SyncState", "UserPresence", "DailyActivitySummary", "ActivityInterval",
  "TimeEntry", "TaskComment", "Customer", "Order", "FollowUp",
];

const entityCall = async (name, operation, args = {}) => {
  const res = await request(`/api/v1/entities/${name}/${operation}`, { body: { args } });
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
};

const createEntityProxy = (name) => ({
  list: (sort, limit) => entityCall(name, "list", { sort, limit }),
  filter: (query, sort, limit) => entityCall(name, "filter", { query, sort, limit }),
  get: (id) => entityCall(name, "get", { id }),
  create: (data) => entityCall(name, "create", { data }),
  update: (id, data) => entityCall(name, "update", { id, data }),
  delete: (id) => entityCall(name, "delete", { id }),
  bulkCreate: async (data) => {
    const out = [];
    for (const item of data || []) out.push(await entityCall(name, "create", { data: item }));
    return out;
  },
  bulkUpdate: async (data) => {
    const out = [];
    for (const item of data || []) out.push(await entityCall(name, "update", { id: item.id, data: item }));
    return out;
  },
  updateMany: (query, update) => entityCall(name, "updateMany", { query, update }),
  deleteMany: (query) => entityCall(name, "deleteMany", { query }),
  subscribe: () => () => {},
  schema: () => entityCall(name, "schema", {}),
});

const entities = {};
ENTITY_NAMES.forEach((name) => {
  entities[name] = createEntityProxy(name);
});

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const integrations = {
  Core: {
    InvokeLLM: async (args) => {
      const res = await request("/api/v1/llm", { body: args, timeout: 60000 });
      if (res.data?.error) throw new Error(res.data.error);
      return res.data;
    },
    UploadFile: async ({ file }) => {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", credentials: "include", body: form });
      return res.json();
    },
    UploadPrivateFile: async ({ file }) => integrations.Core.UploadFile({ file }),
    TranscribeAudio: async ({ file }) => {
      const b64 = await fileToBase64(file);
      const res = await request("/api/functions/transcribePersian", {
        body: { audio_base64: b64, filename: file.name, mime: file.type },
        timeout: 90000,
      });
      if (res.data?.error) throw new Error(res.data.error);
      return { text: res.data?.transcript || res.data?.text || "" };
    },
    GenerateImage: async () => ({ ok: false }),
    GenerateSpeech: async () => ({ ok: false }),
    GenerateVideo: async () => ({ ok: false }),
    SendEmail: async () => ({ ok: false, message: "ارسال ایمیل پیکربندی نشده است." }),
    ExtractDataFromUploadedFile: async () => ({ ok: false }),
    CreateFileSignedUrl: async (args) => ({ url: args.file_url }),
  },
};

const functions = {
  invoke: async (name, payload = {}, opts = {}) => request(`/api/functions/${name}`, { body: payload, timeout: opts.timeout || TIMEOUT_MS }),
};

const listeners = new Map();

function startPoll(convId, cb) {
  const tick = async () => {
    try {
      const res = await request(`/api/agents/conversations/${convId}`, { method: "GET" });
      if (res.data && !res.data.error) cb(res.data);
    } catch {
      /* ignore */
    }
  };
  tick();
  return setInterval(tick, 4000);
}

const agents = {
  listConversations: async ({ agent_name } = {}) => {
    const res = await request("/api/agents/conversations", {
      method: "GET",
      query: { agent_name: agent_name || "report_agent" },
    });
    if (res.data?.error) throw new Error(res.data.error);
    return Array.isArray(res.data) ? res.data : [];
  },
  createConversation: async (payload) => {
    const res = await request("/api/agents/conversations", { body: payload });
    if (res.data?.error) throw new Error(res.data.error);
    return res.data;
  },
  addMessage: async (conv, payload) => {
    const id = conv?.id || conv;
    const res = await request(`/api/agents/conversations/${id}/messages`, { body: payload });
    if (res.data?.error) throw new Error(res.data.error);
    const cbs = listeners.get(id);
    if (cbs) cbs.forEach((fn) => fn(res.data));
    return res.data;
  },
  subscribeToConversation: (convId, cb) => {
    const set = listeners.get(convId) || new Set();
    set.add(cb);
    listeners.set(convId, set);
    const timer = startPoll(convId, cb);
    return () => {
      clearInterval(timer);
      set.delete(cb);
    };
  },
};

export const crmApi = {
  catalog: () => request("/api/v1/crm/catalog", { method: "GET" }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "کاتالوگ در دسترس نیست");
    return r.data;
  }),
  customers: (q = "", extra = {}) => request("/api/v1/customers", { method: "GET", query: { q, ...extra } }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "بارگذاری مشتریان ناموفق بود");
    return r.data;
  }),
  customer: (id) => request(`/api/v1/customers/${id}`, { method: "GET" }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "پرونده یافت نشد");
    return r.data;
  }),
  customerReport: (id) => request(`/api/v1/customers/${id}/report`, { method: "GET" }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "گزارش پرونده در دسترس نیست");
    return r.data;
  }),
  createCustomer: (body) => request("/api/v1/customers", { body }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "ثبت پرونده ناموفق بود");
    return r.data;
  }),
  updateCustomer: (id, body) => request(`/api/v1/customers/${id}`, { method: "PATCH", body }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "به‌روزرسانی پرونده ناموفق بود");
    return r.data;
  }),
  orders: (customer_id) => request("/api/v1/orders", { method: "GET", query: { customer_id } }).then((r) => r.data),
  createOrder: (body) => request("/api/v1/orders", { body }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "ثبت سفارش ناموفق بود");
    return r.data;
  }),
  followUps: (scope = "today") => request("/api/v1/follow-ups", { method: "GET", query: { scope } }).then((r) => r.data),
  createFollowUp: (body) => request("/api/v1/follow-ups", { body }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "ثبت پیگیری ناموفق بود");
    return r.data;
  }),
  updateFollowUp: (id, body) => request(`/api/v1/follow-ups/${id}`, { method: "PATCH", body }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "به‌روزرسانی پیگیری ناموفق بود");
    return r.data;
  }),
  deleteFollowUp: (id) => request(`/api/v1/follow-ups/${id}`, { method: "DELETE" }).then((r) => {
    if (!r.ok) throw new Error(r.data?.error || "حذف پیگیری ناموفق بود");
    return r.data;
  }),
};

export const base44 = {
  entities,
  integrations,
  functions,
  agents,
  auth: {
    me: async () => {
      const res = await request("/api/v1/auth/me", { method: "GET", timeout: 8000, query: { _: Date.now() } });
      if (!res.ok) throw new Error(res.data?.error || "Unauthorized");
      return res.data.employee;
    },
    login: async (email, password) => {
      const attempt = () => request("/api/v1/auth/login", {
        body: { email, password },
        timeout: 20000,
      });
      let res = await attempt();
      if (!res.ok && res.status === 0) {
        res = await attempt();
      }
      if (res.data?.error) throw new Error(res.data.error);
      if (!res.ok) throw new Error("ورود ناموفق بود.");
      return res.data.employee;
    },
    uploadAvatar: async (file) => {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/v1/auth/avatar", { method: "POST", credentials: "include", body: form });
      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) throw new Error(data.error || "بارگذاری عکس ناموفق بود");
      return data.employee;
    },
    deleteAvatar: async () => {
      const res = await fetch("/api/v1/auth/avatar", { method: "DELETE", credentials: "include" });
      let data = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) throw new Error(data.error || "حذف عکس ناموفق بود");
      return data.employee;
    },
  },
  analytics: {},
  users: {},
};
