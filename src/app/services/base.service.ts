import { HttpClient } from "@angular/common/http";
import { Injector } from "@angular/core";
import { environment } from "../../environments/environment";

export default abstract class BaseService<T> {
    protected http: HttpClient;

    protected apiUrl = environment.apiUrl;
    constructor(injector: Injector) {
        this.http = injector.get(HttpClient);
    }
}