import { Socket } from 'socket.io';
import { Request } from 'express';

// Behind Cloudflare and Caddy, the connection comes from Caddy: the visitor's real IP is in
// the X-Real-IP header, which Caddy always overwrites (a visitor can't fake it).
function header_value(value: string | string[] | undefined): string | undefined
{
	return Array.isArray(value) ? value[0] : value;
}

export function socket_ip(socket: Socket): string
{
	return header_value(socket.handshake.headers['x-real-ip']) ?? socket.conn.remoteAddress ?? '';
}

export function request_ip(req: Request): string
{
	return header_value(req.headers['x-real-ip']) ?? req.socket.remoteAddress ?? '';
}
