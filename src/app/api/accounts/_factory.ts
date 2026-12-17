import { CreateAccountUseCase } from "@/modules/accounts/application/usecases/CreateAccountUseCase";
import { DeactivateAccountUseCase } from "@/modules/accounts/application/usecases/DeactivateAccountUseCase";
import { GetAccountByIdUseCase } from "@/modules/accounts/application/usecases/GetAccountByIdUseCase";
import { PaginateAccountsUseCase } from "@/modules/accounts/application/usecases/PaginateAccountsUseCase";
import { AccountController } from "@/modules/accounts/infrastructure/http/AccountController";
import { AccountRepository } from "@/modules/accounts/infrastructure/repo/AccountRepository";

export function createAccountController(): AccountController {
  const accountRepository = new AccountRepository();

  return new AccountController({
    paginateAccountsUseCase: new PaginateAccountsUseCase(accountRepository),
    getAccountByIdUseCase: new GetAccountByIdUseCase(accountRepository),
    createAccountUseCase: new CreateAccountUseCase(accountRepository),
    deactivateAccountUseCase: new DeactivateAccountUseCase(accountRepository),
  });
}
