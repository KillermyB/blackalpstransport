import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/** Faux serveur Resend : clés d'envoi, programmation et annulation comme dans leur documentation. */

export type SentMail = {
  id: string; key: string; to: string[]; from: string; reply_to: string; subject: string; html: string; text: string;
  scheduled_at?: string; attachments?: { filename: string; content: string }[]; canceled?: boolean;
};
type Failure = { status: number; name: string; headers?: Record<string, string> };

export class FakeResend {
  mails: SentMail[] = [];
  /** Chaque appel reçu, dans l'ordre : « POST /emails » */
  calls: string[] = [];
  /** Pannes à servir, une par appel */
  failures: (Failure | "coupure" | null)[] = [];
  /** Refuse les e-mails destinés à ces adresses */
  refused = new Set<string>();
  sendingOnly = false;
  authorization: string | undefined;
  private keys = new Map<string, { body: string; id: string }>();
  private server!: Server;

  async start() {
    this.server = createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const answer = (status: number, data: object, headers: Record<string, string> = {}) =>
          void res.writeHead(status, { "content-type": "application/json", ...headers }).end(JSON.stringify(data));
        const error = (status: number, name: string, headers?: Record<string, string>) => answer(status, { statusCode: status, name, message: name }, headers);
        this.calls.push(`${req.method} ${req.url}`);
        this.authorization = req.headers.authorization;
        const failure = this.failures.shift();
        if (failure === "coupure") return void req.socket.destroy();
        if (failure) return error(failure.status, failure.name, failure.headers);

        const [, id, action] = /^\/emails(?:\/([^/]+))?(?:\/(\w+))?$/.exec(req.url!) ?? [];
        if (id) {
          if (this.sendingOnly) return error(401, "restricted_api_key");
          const mail = this.mails.find((m) => m.id === id);
          if (!mail) return error(404, "not_found");
          if (action !== "cancel") return answer(200, { id, last_event: mail.canceled ? "canceled" : "scheduled" });
          if (mail.canceled) return error(422, "validation_error");
          mail.canceled = true;
          return answer(200, { object: "email", id });
        }
        const key = String(req.headers["idempotency-key"]);
        const known = this.keys.get(key);
        if (known) return known.body === body ? answer(200, { id: known.id }) : error(409, "invalid_idempotent_request");
        const mail = JSON.parse(body) as SentMail;
        if (mail.to.some((a) => this.refused.has(a))) return error(422, "validation_error");
        const sent = { ...mail, id: `mail-${this.mails.length + 1}`, key };
        this.mails.push(sent);
        this.keys.set(key, { body, id: sent.id });
        answer(200, { id: sent.id });
      });
    });
    await new Promise<void>((resolve) => this.server.listen(0, "127.0.0.1", resolve));
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }
  stop() {
    this.server.closeAllConnections();
    this.server.close();
  }
  reset() {
    Object.assign(this, { mails: [], calls: [], failures: [], refused: new Set(), sendingOnly: false });
    this.keys.clear();
  }
  to = (address: string) => this.mails.filter((m) => m.to.includes(address));
  bodies = () => [...this.keys.values()].map((k) => k.body).join("\n");
}
