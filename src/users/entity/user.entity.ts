// src/users/user.entity.ts
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string; // hashed

  // store hashed refresh token(s). For single-device use one field:
  @Column({ nullable: true })
  hashedRefreshToken?: string;

  // optionally add fields: name, createdAt, updatedAt etc.
}
