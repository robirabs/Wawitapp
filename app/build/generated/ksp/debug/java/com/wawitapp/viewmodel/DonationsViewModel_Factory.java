package com.wawitapp.viewmodel;

import com.wawitapp.data.repository.AuthRepository;
import com.wawitapp.data.repository.DonationsRepository;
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
public final class DonationsViewModel_Factory implements Factory<DonationsViewModel> {
  private final Provider<DonationsRepository> donationsRepositoryProvider;

  private final Provider<AuthRepository> authRepositoryProvider;

  public DonationsViewModel_Factory(Provider<DonationsRepository> donationsRepositoryProvider,
      Provider<AuthRepository> authRepositoryProvider) {
    this.donationsRepositoryProvider = donationsRepositoryProvider;
    this.authRepositoryProvider = authRepositoryProvider;
  }

  @Override
  public DonationsViewModel get() {
    return newInstance(donationsRepositoryProvider.get(), authRepositoryProvider.get());
  }

  public static DonationsViewModel_Factory create(
      Provider<DonationsRepository> donationsRepositoryProvider,
      Provider<AuthRepository> authRepositoryProvider) {
    return new DonationsViewModel_Factory(donationsRepositoryProvider, authRepositoryProvider);
  }

  public static DonationsViewModel newInstance(DonationsRepository donationsRepository,
      AuthRepository authRepository) {
    return new DonationsViewModel(donationsRepository, authRepository);
  }
}
