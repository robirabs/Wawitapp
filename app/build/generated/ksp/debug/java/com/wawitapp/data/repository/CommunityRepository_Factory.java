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
public final class CommunityRepository_Factory implements Factory<CommunityRepository> {
  private final Provider<SupabaseClient> supabaseClientProvider;

  public CommunityRepository_Factory(Provider<SupabaseClient> supabaseClientProvider) {
    this.supabaseClientProvider = supabaseClientProvider;
  }

  @Override
  public CommunityRepository get() {
    return newInstance(supabaseClientProvider.get());
  }

  public static CommunityRepository_Factory create(
      Provider<SupabaseClient> supabaseClientProvider) {
    return new CommunityRepository_Factory(supabaseClientProvider);
  }

  public static CommunityRepository newInstance(SupabaseClient supabaseClient) {
    return new CommunityRepository(supabaseClient);
  }
}
