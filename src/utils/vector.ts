export class Vector2D {
  constructor(
    public x: number,
    public y: number,
  ) {}

  add(other: Vector2D): Vector2D {
    return new Vector2D(this.x + other.x, this.y + other.y);
  }

  sub(other: Vector2D): Vector2D {
    return new Vector2D(this.x - other.x, this.y - other.y);
  }

  scale(factor: number): Vector2D {
    return new Vector2D(this.x * factor, this.y * factor);
  }

  magnitudeSq(): number {
    return this.x * this.x + this.y * this.y;
  }

  magnitude(): number {
    return Math.sqrt(this.magnitudeSq());
  }

  normalize(): Vector2D {
    const mag = this.magnitude();
    if (mag === 0) return new Vector2D(0, 0);
    return new Vector2D(this.x / mag, this.y / mag);
  }

  limit(maxMag: number): Vector2D {
    const mag = this.magnitude();
    if (mag > maxMag) {
      return this.normalize().scale(maxMag);
    }
    return this.clone();
  }

  dot(other: Vector2D): number {
    return this.x * other.x + this.y * other.y;
  }

  distanceTo(other: Vector2D): number {
    return Math.sqrt((this.x - other.x) ** 2 + (this.y - other.y) ** 2);
  }

  distanceToWrapped(other: Vector2D, width: number, height: number): number {
    let dx = Math.abs(other.x - this.x);
    let dy = Math.abs(other.y - this.y);
    if (dx > width / 2) dx = width - dx;
    if (dy > height / 2) dy = height - dy;
    return Math.sqrt(dx * dx + dy * dy);
  }

  clone(): Vector2D {
    return new Vector2D(this.x, this.y);
  }

  addMut(other: Vector2D): void {
    this.x += other.x;
    this.y += other.y;
  }

  scaleMut(factor: number): void {
    this.x *= factor;
    this.y *= factor;
  }

  static fromAngle(angle: number, magnitude: number = 1): Vector2D {
    return new Vector2D(Math.cos(angle) * magnitude, Math.sin(angle) * magnitude);
  }

  static zero(): Vector2D {
    return new Vector2D(0, 0);
  }
}
