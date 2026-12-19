import { DeactivateUserUseCase } from "@/modules/users/application/usecases/DeactivateUserUseCase";
import { GetUserByIdUseCase } from "@/modules/users/application/usecases/GetUserByIdUseCase";
import { InviteUserUseCase } from "@/modules/users/application/usecases/InviteUserUseCase";
import { PaginateUsersUseCase } from "@/modules/users/application/usecases/PaginateUsersUseCase";
import { UpdateUserRoleUseCase } from "@/modules/users/application/usecases/UpdateUserRoleUseCase";
import { UserController } from "@/modules/users/infrastructure/http/UserController";
import { UserRepository } from "@/modules/users/infrastructure/repo/UserRepository";

export function createUserController(): UserController {
  const userRepository = new UserRepository();

  return new UserController({
    paginateUsersUseCase: new PaginateUsersUseCase(userRepository),
    getUserByIdUseCase: new GetUserByIdUseCase(userRepository),
    inviteUserUseCase: new InviteUserUseCase(userRepository),
    updateUserRoleUseCase: new UpdateUserRoleUseCase(userRepository),
    deactivateUserUseCase: new DeactivateUserUseCase(userRepository),
  });
}
