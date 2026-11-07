package com.wawitapp.data.repository;

import dagger.internal.DaggerGenerated;
import dagger.internal.Factory;
import dagger.internal.QualifierMetadata;
import dagger.internal.ScopeMetadata;
import io.github.jan.supabase.SupabaseClient;
import javax.annotation.processing.Generated;
import javax.inject.Provider;

@ScopeMetadata("javax.inject.Singleton")
@QualifierMetadata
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
public final class DonationsRepository_Factory implements Factory<DonationsRepository> {
  private final Provider<SupabaseClient> supabaseClientProvider;

  public DonationsRepository_Factory(Provider<SupabaseClient> supabaseClientProvider) {
    this.supabaseClientProvider = supabaseClientProvider;
  }

  @Override
  public DonationsRepository get() {
    return newInstance(supabaseClientProvider.get());
  }

  public static DonationsRepository_Factory create(
      Provider<SupabaseClient> supabaseClientProvider) {
    return new DonationsRepository_Factory(supabaseClientProvider);
  }

  public static DonationsRepository newInstance(SupabaseClient supabaseClient) {
    return new DonationsRepository(supabaseClient);
  }
}
