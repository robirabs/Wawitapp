package com.wawitapp.viewmodel;

import com.wawitapp.data.repository.AuthRepository;
import com.wawitapp.data.repository.CommunityRepository;
import dagger.internal.DaggerGenerated;
import dagger.internal.Factory;
import dagger.internal.QualifierMetadata;
import dagger.internal.ScopeMetadata;
import javax.annotation.processing.Generated;
import javax.inject.Provider;

@ScopeMetadata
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
public final class CommunityViewModel_Factory implements Factory<CommunityViewModel> {
  private final Provider<CommunityRepository> communityRepositoryProvider;

  private final Provider<AuthRepository> authRepositoryProvider;

  public CommunityViewModel_Factory(Provider<CommunityRepository> communityRepositoryProvider,
      Provider<AuthRepository> authRepositoryProvider) {
    this.communityRepositoryProvider = communityRepositoryProvider;
    this.authRepositoryProvider = authRepositoryProvider;
  }

  @Override
  public CommunityViewModel get() {
    return newInstance(communityRepositoryProvider.get(), authRepositoryProvider.get());
  }

  public static CommunityViewModel_Factory create(
      Provider<CommunityRepository> communityRepositoryProvider,
      Provider<AuthRepository> authRepositoryProvider) {
    return new CommunityViewModel_Factory(communityRepositoryProvider, authRepositoryProvider);
  }

  public static CommunityViewModel newInstance(CommunityRepository communityRepository,
      AuthRepository authRepository) {
    return new CommunityViewModel(communityRepository, authRepository);
  }
}
