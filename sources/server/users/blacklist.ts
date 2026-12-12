import { Socket } from "socket.io";
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { promises, writeFile } from 'fs';
import { ClientSocket } from "../properties.js";
import { socket_ip } from '../utils/ip.js';

const blacklist_path = process.env.BLACKLIST_PATH || './blacklist.txt';
let started = false;

let blacklist: string[] = [];
let new_blacklist: string[] = [];

// Load ip's of banned players
async function read_users()
{
	await promises.readFile(blacklist_path, 'utf8').then(data => {
		blacklist.length = 0;
		data.split(/\r?\n/).forEach((line) => {
			blacklist.push(line);
		});
	}).catch(() => {
		// No blacklist file yet: nobody is banned
	});
}

// check if a player is banned
export function is_allowed(ip_address: string)
{
	return blacklist.indexOf(ip_address) == -1 && new_blacklist.indexOf(ip_address) == -1 ;
}

// ban a player
function add(ip_address: string)
{
	new_blacklist.push(ip_address);
}

// merge new_blacklist and write blacklist in text file
async function update_blacklist()
{
	let data: string = '';

	let unique = (element: string) => { if (blacklist.indexOf(element) == -1) blacklist.push(element); };

	new_blacklist.forEach(unique);

	for (let element of blacklist)
		if (element.length > 2)
			data += element + '\n';

	writeFile(blacklist_path, data, () => {});
}

// check player's actions
async function check_socket(socket: Socket, limiter: RateLimiterMemory, reason: string)
{
	try {
		await limiter.consume(socket_ip(socket));
	} catch(rejRes) {
		let ban = socket_ip(socket);
		console.log('[' + new Date().toTimeString().split(' ')[0] + '] ' + ban + ' Banned : ' + reason);
		add(ban)
		socket.disconnect();
	}
}

// blacklist events
export function events(socket: Socket)
{
	// load the blacklist and save it every 15 s, once for the whole server
	// (this used to start a new timer on every connection, which piled up forever)
	if (!started)
	{
		started = true;
		read_users();

		setInterval(async () =>
		{
			await update_blacklist();
		}, 15000);
	}

	// limiter of gathering moves
	const moves_limiter = new RateLimiterMemory(
	{
		points: 10,
		duration: 1
	});

	// limiter of logins
	const login_limiter = new RateLimiterMemory(
	{
		points: 10,
		duration: 10
	});

	socket.on(ClientSocket.MOVES, async (_) => {
		check_socket(socket, moves_limiter, 'too many moves');
	});

	socket.on(ClientSocket.LOGIN, async (_) => {
		check_socket(socket, login_limiter, 'too many logins');
	});
}
