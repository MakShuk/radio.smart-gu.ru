import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * Настройка Swagger документации для development режима
 */
export function setupSwagger(app: INestApplication): void {
  if (process.env.NODE_ENV === 'development' || process.env.ENABLE_SWAGGER === 'true') {
    const config = new DocumentBuilder()
      .setTitle('Smart Guru Admin API')
      .setDescription(
        'Документация API (включая раздел Admin). Доступна только в development среде.',
      )
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          in: 'header',
          name: 'Authorization',
          description: 'Введите JWT access токен в формате: Bearer <token>',
        },
        'access-token',
      )
      // Предопределённые группы раздела Admin для удобной навигации
      .addTag('Admin: Users')
      .addTag('Admin: Articles')
      .addTag('Admin: Taxonomy')
      .addTag('Admin: Media')
      .addTag('HLS')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }
}
