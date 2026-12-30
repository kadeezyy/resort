import { askForPassword, isLoggedIn } from "./login";
import { answerApi } from "./routes";
import { VIOLATIONS, violationResponse } from "./violations";

const API_PATH = "/api/";

interface Environment {
  DATABASE: D1Database;
  INTERFACE: Fetcher;
  LOGIN?: string;
  PASSWORD?: string;
}

export default {
  async fetch(request, environment) {
    const { DATABASE, INTERFACE, LOGIN, PASSWORD } = environment;

    if (!LOGIN || !PASSWORD) {
      return violationResponse(VIOLATIONS.serviceNotConfigured);
    }
    if (!(await isLoggedIn(request, LOGIN, PASSWORD))) {
      return askForPassword();
    }

    const isApiRequest = new URL(request.url).pathname.startsWith(API_PATH);
    return isApiRequest ? answerApi(request, DATABASE) : INTERFACE.fetch(request);
  },
} satisfies ExportedHandler<Environment>;
