import bcrypt from 'bcrypt';
import { instanceToPlain } from 'class-transformer';
import { User } from '../entity/user.entity';
import { UserRepository } from '../repository/user.repository';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import {
  NotFoundException,
  ConflictException,
} from '../../../common/exceptions/http.exception';

export class UserService {
  private readonly userRepository: UserRepository;
  private static readonly SALT_ROUNDS = 12;

  constructor() {
    this.userRepository = new UserRepository();
  }

  async findAll(): Promise<Record<string, unknown>[]> {
    const users = await this.userRepository.findAll();
    return users.map((u) => instanceToPlain(u)) as Record<string, unknown>[];
  }

  async findById(id: number): Promise<Record<string, unknown>> {
    const user = await this.findUserOrFail(id);
    return instanceToPlain(user) as Record<string, unknown>;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  async create(dto: CreateUserDto): Promise<Record<string, unknown>> {
    const exists = await this.userRepository.existsByEmail(dto.email);
    if (exists) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(dto.password, UserService.SALT_ROUNDS);
    const user = await this.userRepository.create({
      ...dto,
      password: hashedPassword,
    });

    return instanceToPlain(user) as Record<string, unknown>;
  }

  async update(id: number, dto: UpdateUserDto): Promise<Record<string, unknown>> {
    await this.findUserOrFail(id);
    const updated = await this.userRepository.update(id, dto);
    return instanceToPlain(updated) as Record<string, unknown>;
  }

  async delete(id: number): Promise<void> {
    const deleted = await this.userRepository.delete(id);
    if (!deleted) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  private async findUserOrFail(id: number): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    return user;
  }
}
