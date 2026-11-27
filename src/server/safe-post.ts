import "server-only";

import { lookup } from "node:dns";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

// Webhook addresses come from users, so the server must never be talked into
// calling itself, its private network or a cloud metadata service.
const blocked4 = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) {
  blocked4.addSubnet(network, prefix, "ipv4");
}

// For IPv6 only global unicast is allowed, minus ranges that wrap IPv4.
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");
const blocked6 = new BlockList();
blocked6.addSubnet("2001::", 32, "ipv6");
blocked6.addSubnet("2001:db8::", 32, "ipv6");
blocked6.addSubnet("2002::", 16, "ipv6");

export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blocked4.check(address, "ipv4");
  if (family === 6) {
    return global6.check(address, "ipv6") && !blocked6.check(address, "ipv6");
  }
  return false;
}

/** Local testing only; ignored in production. */
const allowPrivate = () =>
  process.env.NODE_ENV !== "production" && process.env.WEBHOOK_ALLOW_PRIVATE === "1";

// Checks the address actually being connected to, so DNS can't be switched
// between a check and the request.
const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    if (!allowPrivate() && addresses.some(({ address }) => !isPublicAddress(address))) {
      return callback(new Error("private address"), "", 4);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

/** POSTs once, without following redirects, and returns a short outcome. */
export function safePost(
  target: string,
  body: string,
  headers: Record<string, string>,
): Promise<string> {
  return new Promise((resolve) => {
    let url: URL;
    try {
      url = new URL(target);
    } catch {
      return resolve("Invalid URL");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return resolve("Invalid URL");
    }
    // An IP written in the URL never reaches the lookup above.
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && !allowPrivate() && !isPublicAddress(host)) {
      return resolve("Blocked: private address");
    }

    const send = url.protocol === "https:" ? httpsRequest : httpRequest;
    const request = send(
      url,
      {
        method: "POST",
        headers: { ...headers, "Content-Length": String(Buffer.byteLength(body)) },
        lookup: publicLookup,
        agent: false,
        signal: AbortSignal.timeout(5000),
      },
      (response) => {
        resolve(`HTTP ${response.statusCode}`);
        response.destroy();
      },
    );
    request.on("error", (error) => {
      resolve(
        error.message === "private address" ? "Blocked: private address"
        : error.name === "AbortError" ? "Timed out"
        : "Could not connect",
      );
    });
    request.end(body);
  });
}
