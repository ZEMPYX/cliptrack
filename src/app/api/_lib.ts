import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { z } from "zod";
import { NotFoundError, UserError } from "@/lib/repo";
import { fieldErrors } from "@/lib/validation";

/** Wraps a route handler so bad input and known errors come back as clean JSON. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      unstable_rethrow(err); // let Next.js's own control-flow signals through
      if (err instanceof z.ZodError) {
        return NextResponse.json({ error: "Invalid input", fields: fieldErrors(err) }, { status: 400 });
      }
      if (err instanceof NotFoundError) {
        return NextResponse.json({ error: err.message }, { status: 404 });
      }
      if (err instanceof UserError) {
        return NextResponse.json({ error: err.message }, { status: 409 });
      }
      if (err instanceof SyntaxError) {
        return NextResponse.json({ error: "Body must be valid JSON" }, { status: 400 });
      }
      console.error(err);
      return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
  };
}

export const notFound = (what: string) => NextResponse.json({ error: `${what} not found` }, { status: 404 });

/** Parses a numeric route id, or returns null if it isn't a positive integer. */
export function parseId(raw: string): number | null {
  return /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
}
