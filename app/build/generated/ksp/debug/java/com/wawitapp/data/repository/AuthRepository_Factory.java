package com.wawitapp.data.repository;

import android.content.Context;
import dagger.internal.DaggerGenerated;
import dagger.internal.Factory;
import dagger.internal.QualifierMetadata;
import dagger.internal.ScopeMetadata;
import io.github.jan.supabase.SupabaseClient;
import javax.annotation.processing.Generated;
import javax.inject.Provider;

@ScopeMetadata("javax.inject.Singleton")
@QualifierMetadata("dagger.hilt.android.qualifiers.ApplicationContext")
@DaggerGenerated
@Generated(
    value = "dagger.internal.codegen.ComponentProcessor",
    comments = "https://dagger.dev"
)
@SuppressWarnings({
    "unchecked",
    "rawtypes",
    "KotlinInternal",
    "KotlinInternalInJava",
    "cast",
    "deprecation"
})
public final class AuthRepository_Factory implements Factory<AuthRepository> {
  private final Provider<Context> contextProvider;

  private final Provider<SupabaseClient> supabaseClientProvider;

  public AuthRepository_Factory(Provider<Context> contextProvider,
      Provider<SupabaseClient> supabaseClientProvider) {
    this.contextProvider = contextProvider;
    this.supabaseClientProvider = supabaseClientProvider;
  }

  @Override
  public AuthRepository get() {
    return newInstance(contextProvider.get(), supabaseClientProvider.get());
  }

  public static AuthRepository_Factory create(Provider<Context> contextProvider,
      Provider<SupabaseClient> supabaseClientProvider) {
    return new AuthRepository_Factory(contextProvider, supabaseClientProvider);
  }

  public static AuthRepository newInstance(Context context, SupabaseClient supabaseClient) {
    return new AuthRepository(context, supabaseClient);
  }
}
