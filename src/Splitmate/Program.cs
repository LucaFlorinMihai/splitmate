using Microsoft.AspNetCore.Authentication.BearerToken;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;
using SplitmateAPI.Data;
using SplitmateAPI.Services;

namespace Splitmate
{
    public class Program
    {
        private const string FrontendCorsPolicy = "Frontend";

        public static void Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            ConfigureDatabase(builder);
            ConfigureAuthentication(builder);
            ConfigureCors(builder);

            builder.Services.AddControllers();
            builder.Services.AddHealthChecks();
            builder.Services.AddEndpointsApiExplorer();
            ConfigureSwagger(builder);

            var app = builder.Build();
            ApplyDatabaseMigrations(app);

            app.UseForwardedHeaders(new ForwardedHeadersOptions
            {
                ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
            });

            app.UseExceptionHandler(errorApp => errorApp.Run(WriteInternalError));

            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            app.UseCors(FrontendCorsPolicy);
            app.UseAuthentication();
            app.UseAuthorization();

            app.MapControllers();
            app.MapHealthChecks("/health");

            app.Run();
        }

        private static void ConfigureDatabase(WebApplicationBuilder builder)
        {
            var connectionString = Environment.GetEnvironmentVariable("SPLITMATE_CONNECTION_STRING");
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
            }

            if (string.IsNullOrWhiteSpace(connectionString))
            {
                throw new InvalidOperationException(
                    "Lipsește connection string-ul. Setează ConnectionStrings__DefaultConnection sau SPLITMATE_CONNECTION_STRING.");
            }

            builder.Services.AddDbContext<SplitmateDbContext>(options =>
                options.UseSqlServer(connectionString, sql =>
                    sql.EnableRetryOnFailure(maxRetryCount: 5, maxRetryDelay: TimeSpan.FromSeconds(10), errorNumbersToAdd: null)));
        }

        private static void ConfigureAuthentication(WebApplicationBuilder builder)
        {
            builder.Services
                .AddAuthentication(BearerTokenDefaults.AuthenticationScheme)
                .AddBearerToken(options => options.BearerTokenExpiration = TimeSpan.FromDays(7));
            builder.Services.AddAuthorization();
            builder.Services.AddSingleton<TokenService>();
        }

        private static void ConfigureCors(WebApplicationBuilder builder)
        {
            var allowedOrigins = (builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>())
                .Where(origin => !string.IsNullOrWhiteSpace(origin))
                .Select(origin => origin.TrimEnd('/'))
                .ToArray();

            if (allowedOrigins.Length == 0)
            {
                allowedOrigins = new[] { "http://localhost:3000" };
            }

            builder.Services.AddCors(options => options.AddPolicy(FrontendCorsPolicy, policy =>
                policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));
        }

        private static void ConfigureSwagger(WebApplicationBuilder builder)
        {
            builder.Services.AddSwaggerGen(options =>
            {
                var scheme = new OpenApiSecurityScheme
                {
                    Type = SecuritySchemeType.Http,
                    Scheme = "bearer",
                    Description = "Valoarea \"token\" primită la login.",
                    Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
                };
                options.AddSecurityDefinition("Bearer", scheme);
                options.AddSecurityRequirement(new OpenApiSecurityRequirement { [scheme] = Array.Empty<string>() });
            });
        }

        private static async Task WriteInternalError(HttpContext context)
        {
            var error = context.Features.Get<IExceptionHandlerPathFeature>()?.Error;
            context.RequestServices.GetRequiredService<ILogger<Program>>()
                .LogError(error, "Unhandled exception for {Path}", context.Request.Path);

            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            await context.Response.WriteAsJsonAsync(new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Serverul a întâmpinat o eroare. Încearcă din nou în câteva secunde."
            }, options: null, contentType: "application/problem+json");
        }

        private static void ApplyDatabaseMigrations(WebApplication app)
        {
            using var scope = app.Services.CreateScope();
            var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
            var dbContext = scope.ServiceProvider.GetRequiredService<SplitmateDbContext>();

            try
            {
                if (dbContext.Database.IsRelational())
                {
                    dbContext.Database.Migrate();
                    logger.LogInformation("Database migrations applied successfully.");
                }
            }
            catch (Exception ex)
            {
                logger.LogCritical(ex, "Failed to apply database migrations at startup.");
                throw;
            }
        }
    }
}
