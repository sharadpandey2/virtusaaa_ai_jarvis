import "reflect-metadata";
import { env } from "@Cash-Liquidity/env/server";
import { NestFactory } from "@nestjs/core";
import { toNodeHandler } from "better-auth/node";
import express from "express";
import { AppModule } from "./app.module";
import { auth } from "@Cash-Liquidity/auth";

async function bootstrap() {
	const app = await NestFactory.create(AppModule, { bodyParser: false });

	const allowedOrigins = [
		env.CORS_ORIGIN,
		env.CORS_ORIGIN.replace("localhost", "127.0.0.1"),
		env.CORS_ORIGIN.replace("127.0.0.1", "localhost"),
	];

	app.enableCors({
		origin: allowedOrigins,
		methods: ["GET", "POST", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization"],
		credentials: true,
	});

	const expressApp = app.getHttpAdapter().getInstance();
	expressApp.use((_req: any, res: any, next: () => void) => {
		res.setHeader("X-Content-Type-Options", "nosniff");
		res.setHeader("X-Frame-Options", "DENY");
		res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
		res.setHeader("X-XSS-Protection", "0");
		if (env.NODE_ENV === "production") {
			res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
		}
		next();
	});
	expressApp.all("/api/auth/*path", (req: any, res: any) => {
		const target = `${env.BETTER_AUTH_URL}${req.originalUrl.replace(/^\/api\/auth/, "")}`;
		res.redirect(307, target);
	});
	expressApp.use(express.json());
	expressApp.use(express.urlencoded({ extended: true }));

	await app.listen(3000);
	console.log("Server is running on http://localhost:3000");
}

bootstrap();
