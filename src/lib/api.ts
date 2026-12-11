import { ZodError, type z } from "zod";
import { getSession } from "@/lib/auth";
import { firstError } from "@/lib/validators";
import type { Role, SessionUser } from "@/lib/types";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Ctx = { params: Promise<Record<string, string>> };
type HandlerArgs = { req: Request; user: SessionUser; params: Record<string, string> };

const FIELD_LABEL: Record<string, string> = {
  sku: "SKU",
  username: "Username",
  name: "Nama",
  invoice_no: "Nomor invoice",
};

function pgError(e: unknown): { code?: string; detail?: string } | null {
  let cur = e as { code?: string; detail?: string; cause?: unknown } | undefined;
  for (let i = 0; i < 3 && cur; i++) {
    if (cur.code) return cur;
    cur = cur.cause as typeof cur;
  }
  return null;
}

function errorResponse(e: unknown): Response {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  if (e instanceof ZodError) return Response.json({ error: firstError(e) }, { status: 400 });
  const pg = pgError(e);
  if (pg?.code === "23505") {
    const key = /Key \((\w+)\)/.exec(pg.detail ?? "")?.[1] ?? "";
    return Response.json(
      { error: `${FIELD_LABEL[key] ?? "Data"} sudah digunakan, gunakan nilai lain` },
      { status: 409 },
    );
  }
  if (pg?.code === "23503") {
    return Response.json(
      {
        error:
          "Data tidak dapat dihapus karena masih terhubung dengan data lain (mis. transaksi). Nonaktifkan saja jika diperlukan.",
      },
      { status: 409 },
    );
  }
  console.error(e);
  return Response.json({ error: "Terjadi kesalahan pada server" }, { status: 500 });
}

/**
 * Pembungkus route handler: autentikasi, otorisasi berbasis peran (RBAC),
 * dan penanganan error seragam. `roles = null` berarti semua peran login.
 */
export function route(roles: Role[] | null, handler: (a: HandlerArgs) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const user = await getSession();
      if (!user) throw new HttpError(401, "Sesi berakhir, silakan login kembali");
      if (roles && !roles.includes(user.role)) {
        throw new HttpError(403, "Anda tidak memiliki akses ke endpoint ini");
      }
      const params = ctx?.params ? await ctx.params : {};
      const data = await handler({ req, user, params });
      return data instanceof Response ? data : Response.json(data);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export { errorResponse };

export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.output<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new HttpError(400, "Body permintaan tidak valid");
  }
  return schema.parse(json);
}

export function idParam(params: Record<string, string>): number {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, "ID tidak valid");
  return id;
}
