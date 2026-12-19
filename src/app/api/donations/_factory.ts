import { CreateCampaignUseCase } from "@/modules/donations/application/usecases/CreateCampaignUseCase";
import { CreateDonationCheckoutUseCase } from "@/modules/donations/application/usecases/CreateDonationCheckoutUseCase";
import { CreatePledgeUseCase } from "@/modules/donations/application/usecases/CreatePledgeUseCase";
import { GetDonationReceiptUseCase } from "@/modules/donations/application/usecases/GetDonationReceiptUseCase";
import { GetDonationStatusUseCase } from "@/modules/donations/application/usecases/GetDonationStatusUseCase";
import { PaginateCampaignsUseCase } from "@/modules/donations/application/usecases/PaginateCampaignsUseCase";
import { PaginateDonationsUseCase } from "@/modules/donations/application/usecases/PaginateDonationsUseCase";
import { PaginatePledgesUseCase } from "@/modules/donations/application/usecases/PaginatePledgesUseCase";
import { UpdateCampaignStatusUseCase } from "@/modules/donations/application/usecases/UpdateCampaignStatusUseCase";
import { DonationController } from "@/modules/donations/infrastructure/http/DonationController";
import { DonationRepository } from "@/modules/donations/infrastructure/repo/DonationRepository";

export function createDonationController(): DonationController {
  const donationRepository = new DonationRepository();

  return new DonationController({
    paginateCampaignsUseCase: new PaginateCampaignsUseCase(donationRepository),
    createCampaignUseCase: new CreateCampaignUseCase(donationRepository),
    updateCampaignStatusUseCase: new UpdateCampaignStatusUseCase(
      donationRepository,
    ),
    paginateDonationsUseCase: new PaginateDonationsUseCase(donationRepository),
    createDonationCheckoutUseCase: new CreateDonationCheckoutUseCase(
      donationRepository,
    ),
    getDonationStatusUseCase: new GetDonationStatusUseCase(donationRepository),
    getDonationReceiptUseCase: new GetDonationReceiptUseCase(
      donationRepository,
    ),
    createPledgeUseCase: new CreatePledgeUseCase(donationRepository),
    paginatePledgesUseCase: new PaginatePledgesUseCase(donationRepository),
    donationRepository,
  });
}
