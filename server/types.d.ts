// Augments Express's Request type with the demo session field we attach
// in the cookie-session middleware (server/app.ts).
declare namespace Express {
  export interface Request {
    activeUserId: string;
  }
}
