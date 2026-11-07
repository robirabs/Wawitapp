package com.wawitapp.viewmodel;

import com.wawitapp.data.repository.AuthRepository;
import com.wawitapp.data.repository.ForumsRepository;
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
public final class ForumsViewModel_Factory implements Factory<ForumsViewModel> {
  private final Provider<ForumsRepository> forumsRepositoryProvider;

  private final Provider<AuthRepository> authRepositoryProvider;

  public ForumsViewModel_Factory(Provider<ForumsRepository> forumsRepositoryProvider,
      Provider<AuthRepository> authRepositoryProvider) {
    this.forumsRepositoryProvider = forumsRepositoryProvider;
    this.authRepositoryProvider = authRepositoryProvider;
  }

  @Override
  public ForumsViewModel get() {
    return newInstance(forumsRepositoryProvider.get(), authRepositoryProvider.get());
  }

  public static ForumsViewModel_Factory create(Provider<ForumsRepository> forumsRepositoryProvider,
      Provider<AuthRepository> authRepositoryProvider) {
    return new ForumsViewModel_Factory(forumsRepositoryProvider, authRepositoryProvider);
  }

  public static ForumsViewModel newInstance(ForumsRepository forumsRepository,
      AuthRepository authRepository) {
    return new ForumsViewModel(forumsRepository, authRepository);
  }
}
