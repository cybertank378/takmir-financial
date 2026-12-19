// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPaginationMeta } from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { IDEMPOTENCY_KEY_HEADER } from "@/libs/constants/app";
import { CreateCampaignUseCase } from "@/modules/donations/application/usecases/CreateCampaignUseCase";
import { CreateDonationCheckoutUseCase } from "@/modules/donations/application/usecases/CreateDonationCheckoutUseCase";
import { CreatePledgeUseCase } from "@/modules/donations/application/usecases/CreatePledgeUseCase";
import { GetDonationReceiptUseCase } from "@/modules/donations/application/usecases/GetDonationReceiptUseCase";
import { GetDonationStatusUseCase } from "@/modules/donations/application/usecases/GetDonationStatusUseCase";
import { GetDonorAnnualSummaryUseCase } from "@/modules/donations/application/usecases/GetDonorAnnualSummaryUseCase";
import { PaginateCampaignsUseCase } from "@/modules/donations/application/usecases/PaginateCampaignsUseCase";
import { PaginateDonationsUseCase } from "@/modules/donations/application/usecases/PaginateDonationsUseCase";
import { PaginatePledgesUseCase } from "@/modules/donations/application/usecases/PaginatePledgesUseCase";
import { UpdateCampaignStatusUseCase } from "@/modules/donations/application/usecases/UpdateCampaignStatusUseCase";
import type {
  BackendCampaignPayload,
  BackendDonationPayload,
  BackendPledgePayload,
  DonationReceiptResponseDTO,
} from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { IDonationRepository } from "@/modules/donations/domain/interfaces/IDonationRepository";
import { CampaignMapper } from "@/modules/donations/domain/mappers/CampaignMapper";
import { DonationMapper } from "@/modules/donations/domain/mappers/DonationMapper";
import { PledgeMapper } from "@/modules/donations/domain/mappers/PledgeMapper";
import { DonationAuthorizationPolicy } from "@/modules/donations/domain/policies/DonationAuthorizationPolicy";
import { DonationController } from "@/modules/donations/infrastructure/http/DonationController";
import { DonationRepository } from "@/modules/donations/infrastructure/repo/DonationRepository";
import {
  createCampaignSchema,
  createDonationCheckoutSchema,
  createPledgeSchema,
  updateCampaignStatusSchema,
} from "@/modules/donations/infrastructure/validators/donation.validator";

const { getAuthContextMock } = vi.hoisted(() => ({
  getAuthContextMock: vi.fn(),
}));

vi.mock("@/security/AuthContext", () => ({
  getAuthContext: getAuthContextMock,
}));

const UUID_CAMPAIGN = "11111111-1111-4111-8111-111111111111";
const UUID_FUND = "22222222-2222-4222-8222-222222222222";
const UUID_DONATION = "33333333-3333-4333-8333-333333333333";
const UUID_PLEDGE = "44444444-4444-4444-8444-444444444444";

function makeBackendPledge(
  overrides: Partial<BackendPledgePayload> = {},
): BackendPledgePayload {
  return {
    id: UUID_PLEDGE,
    tenant_id: "tenant-1",
    campaign_id: UUID_CAMPAIGN,
    donor_name: "H. Ahmad Fauzi",
    donor_contact: "081234567890",
    amount: 250_000,
    frequency: "MONTHLY",
    status: "ACTIVE",
    next_due_date: "2027-01-05",
    ...overrides,
  };
}

function makeSampleReceipt(
  overrides: Partial<DonationReceiptResponseDTO> = {},
): DonationReceiptResponseDTO {
  return {
    receiptNumber: "KWT-2026-0001",
    donationId: UUID_DONATION,
    mosqueName: "Masjid Al-Ikhlas",
    mosqueAddress: "Jl. Masjid No. 1, Kota Tangerang",
    campaignTitle: "Renovasi Kubah Masjid",
    fundName: "Dana Pembangunan",
    fundRestrictionType: "RESTRICTED",
    donorName: "Ahmad Fauzi",
    isAnonymous: false,
    amount: 500_000,
    formattedAmount: "Rp 500.000",
    paymentMethod: "QRIS",
    paidAt: "2026-12-18T08:00:00Z",
    issuedAt: "2026-12-18T08:01:00Z",
    ...overrides,
  };
}

function makeBackendCampaign(
  overrides: Partial<BackendCampaignPayload> = {},
): BackendCampaignPayload {
  return {
    id: UUID_CAMPAIGN,
    tenant_id: "tenant-1",
    fund_id: UUID_FUND,
    title: "Renovasi Kubah Masjid",
    slug: "renovasi-kubah-masjid",
    description: "Penggalangan dana kubah",
    target_amount: 100_000_000,
    collected_amount: 45_000_000,
    status: "ACTIVE",
    start_date: "2026-12-01",
    end_date: "2026-12-31",
    qris_payload: "00020101021226680016ID.CO.QRIS.WWW",
    ...overrides,
  };
}

function makeBackendDonation(
  overrides: Partial<BackendDonationPayload> = {},
): BackendDonationPayload {
  return {
    id: UUID_DONATION,
    campaign_id: UUID_CAMPAIGN,
    donor_name: "Ahmad Fauzi",
    is_anonymous: false,
    amount: 100_000,
    payment_method: "QRIS",
    status: "PENDING",
    payment_url: "https://pay.takmiramanah.id/inv/123",
    qr_string: "000201010212...",
    expires_at: "2026-12-17T23:59:59Z",
    paid_at: null,
    ...overrides,
  };
}

function makeMockDonationRepo(
  overrides: Partial<IDonationRepository> = {},
): IDonationRepository {
  const campaign = CampaignMapper.toDomain(makeBackendCampaign()).getValue();
  const donation = DonationMapper.toDomain(makeBackendDonation()).getValue();
  const pledge = PledgeMapper.toDomain(makeBackendPledge()).getValue();
  const receipt = makeSampleReceipt();

  return {
    paginateCampaigns: vi.fn(async () =>
      Result.ok({
        items: [campaign],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    ),
    getCampaignById: vi.fn(async () => Result.ok(campaign)),
    createCampaign: vi.fn(async () => Result.ok(campaign)),
    updateCampaignStatus: vi.fn(async () =>
      Result.ok(
        CampaignMapper.toDomain(
          makeBackendCampaign({ status: "PAUSED" }),
        ).getValue(),
      ),
    ),
    paginateDonations: vi.fn(async () =>
      Result.ok({
        items: [donation],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    ),
    createDonationCheckout: vi.fn(async () => Result.ok(donation)),
    getDonationById: vi.fn(async () => Result.ok(donation)),
    getDonationReceipt: vi.fn(async () => Result.ok(receipt)),
    getDonorAnnualSummary: vi.fn(async () =>
      Result.ok({
        donorName: "Ahmad Fauzi",
        year: 2026,
        totalDonationsCount: 2,
        totalAmount: 750_000,
        formattedTotalAmount: "Rp 750.000",
        items: [
          {
            donationId: UUID_DONATION,
            receiptNumber: "KWT-2026-0001",
            campaignTitle: "Renovasi Kubah Masjid",
            fundName: "Dana Pembangunan",
            amount: 500_000,
            formattedAmount: "Rp 500.000",
            paidAt: "2026-12-18T08:00:00Z",
          },
          {
            donationId: UUID_PLEDGE,
            receiptNumber: "KWT-2026-0002",
            campaignTitle: "Infaq Operasional",
            fundName: "Dana Umum",
            amount: 250_000,
            formattedAmount: "Rp 250.000",
            paidAt: "2026-12-19T08:00:00Z",
          },
        ],
      }),
    ),
    createPledge: vi.fn(async () => Result.ok(pledge)),
    paginatePledges: vi.fn(async () =>
      Result.ok({
        items: [pledge],
        pagination: createPaginationMeta(1, 20, 1),
      }),
    ),
    ...overrides,
  };
}

describe("Donations & Campaigns Module (Unit Tests — Triple-A)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  describe("Entities, Mappers, & Validators", () => {
    it("maps campaign & donation payloads accurately including anonymous masking and progress (positive)", () => {
      // Arrange
      const campRes = CampaignMapper.toDomain(makeBackendCampaign());
      const anonRes = DonationMapper.toDomain(
        makeBackendDonation({ is_anonymous: true, donor_name: "Budi" }),
      );

      // Act
      const campDto = CampaignMapper.toResponseDTO(campRes.getValue());
      const anonDto = DonationMapper.toResponseDTO(anonRes.getValue());

      // Assert
      expect(campDto.progressPercentage).toBe(45);
      expect(campDto.formattedTargetAmount).toBe("Rp 100.000.000");
      expect(anonDto.donorName).toBe("Hamba Allah");
      expect(anonRes.getValue().rawDonorName).toBe("Budi");
    });

    it("rejects invalid Money in mappers and rejects float/negative/below-minimum in Zod validators (negative)", () => {
      // Arrange & Act
      const badCampTarget = CampaignMapper.toDomain(
        makeBackendCampaign({ target_amount: -1000 }),
      );
      const badCampCollected = CampaignMapper.toDomain(
        makeBackendCampaign({ collected_amount: 12.5 }),
      );
      const badDonAmount = DonationMapper.toDomain(
        makeBackendDonation({ amount: 50.75 }),
      );

      const invalidCampaignZod = createCampaignSchema.safeParse({
        fundId: UUID_FUND,
        title: "Ab",
        slug: "Invalid Slug!",
        targetAmount: 1000.5,
        startDate: "invalid-date",
      });
      const invalidDonationZod = createDonationCheckoutSchema.safeParse({
        campaignId: UUID_CAMPAIGN,
        donorName: "A",
        amount: 5_000,
        paymentMethod: "QRIS",
      });
      const invalidStatusZod = updateCampaignStatusSchema.safeParse({
        status: "DELETED",
      });

      // Assert
      expect(badCampTarget.isFailure).toBe(true);
      expect(badCampCollected.isFailure).toBe(true);
      expect(badDonAmount.isFailure).toBe(true);
      expect(invalidCampaignZod.success).toBe(false);
      expect(invalidDonationZod.success).toBe(false);
      expect(invalidStatusZod.success).toBe(false);
    });
  });

  describe("DonationAuthorizationPolicy", () => {
    it("allows OWNER/TREASURER to manage campaigns, AUDITOR to read, and public to checkout (positive & negative)", async () => {
      // Arrange
      const owner = { userId: "u-1", role: "OWNER", tenantId: "t-1" };
      const treasurer = { userId: "u-2", role: "TREASURER", tenantId: "t-1" };
      const auditor = { userId: "u-3", role: "AUDITOR", tenantId: "t-1" };
      const staff = { userId: "u-4", role: "STAFF", tenantId: "t-1" };

      // Act & Assert
      expect(
        (await DonationAuthorizationPolicy.canManageCampaign(owner)).isSuccess,
      ).toBe(true);
      expect(
        (await DonationAuthorizationPolicy.canManageCampaign(treasurer))
          .isSuccess,
      ).toBe(true);
      expect(
        (await DonationAuthorizationPolicy.canManageCampaign(auditor))
          .isFailure,
      ).toBe(true);
      expect(
        (await DonationAuthorizationPolicy.canManageCampaign(staff)).isFailure,
      ).toBe(true);
      expect(
        (await DonationAuthorizationPolicy.canReadDonations(auditor)).isSuccess,
      ).toBe(true);
      expect(DonationAuthorizationPolicy.canCheckoutPublic().isSuccess).toBe(
        true,
      );
    });
  });

  describe("Donation UseCases", () => {
    const owner = { userId: "u-1", role: "OWNER", tenantId: "t-1" };
    const auditor = { userId: "u-3", role: "AUDITOR", tenantId: "t-1" };

    it("executes all 6 UseCases for valid and invalid scenarios", async () => {
      // Arrange
      const repo = makeMockDonationRepo();
      const paginateCampUc = new PaginateCampaignsUseCase(repo);
      const createCampUc = new CreateCampaignUseCase(repo);
      const updateStatusUc = new UpdateCampaignStatusUseCase(repo);
      const paginateDonUc = new PaginateDonationsUseCase(repo);
      const checkoutUc = new CreateDonationCheckoutUseCase(repo);
      const statusUc = new GetDonationStatusUseCase(repo);

      // Act: Positive
      const campList = await paginateCampUc.execute({
        query: { page: 1, limit: 10 },
      });
      const campCreated = await createCampUc.execute({
        context: owner,
        dto: {
          fundId: UUID_FUND,
          title: "Wakaf Sumur",
          targetAmount: 50_000_000,
          startDate: "2026-12-01",
        },
        idempotencyKey: "idem-camp-1",
      });
      const campUpdated = await updateStatusUc.execute({
        context: owner,
        id: UUID_CAMPAIGN,
        status: "PAUSED",
      });
      const donList = await paginateDonUc.execute({
        context: auditor,
        query: { page: 1, limit: 10 },
      });
      const donCheckout = await checkoutUc.execute({
        dto: {
          campaignId: UUID_CAMPAIGN,
          donorName: "Ahmad",
          amount: 50_000,
          paymentMethod: "QRIS",
        },
        idempotencyKey: "idem-don-1",
      });
      const donStatus = await statusUc.execute({ id: UUID_DONATION });

      // Act: Negative
      const forbiddenCreate = await createCampUc.execute({
        context: auditor,
        dto: {
          fundId: UUID_FUND,
          title: "Wakaf",
          targetAmount: 10_000_000,
          startDate: "2026-12-01",
        },
      });
      const belowMinDonation = await checkoutUc.execute({
        dto: {
          campaignId: UUID_CAMPAIGN,
          donorName: "Ahmad",
          amount: 5_000,
          paymentMethod: "QRIS",
        },
      });
      vi.mocked(repo.getDonationById).mockResolvedValueOnce(Result.ok(null));
      const notFoundStatus = await statusUc.execute({ id: UUID_DONATION });

      // Assert
      expect(campList.isSuccess).toBe(true);
      expect(campCreated.isSuccess).toBe(true);
      expect(campUpdated.isSuccess).toBe(true);
      expect(donList.isSuccess).toBe(true);
      expect(donCheckout.isSuccess).toBe(true);
      expect(donStatus.isSuccess).toBe(true);
      expect(forbiddenCreate.getError().statusCode).toBe(403);
      expect(belowMinDonation.getError().code).toBe("ERR_MIN_DONATION_AMOUNT");
      expect(notFoundStatus.getError().statusCode).toBe(404);
    });
  });

  describe("DonationRepository & DonationController", () => {
    it("sends Idempotency-Key to Golang donation-service and handles gateway/network errors", async () => {
      // Arrange
      getAuthContextMock.mockResolvedValue({
        userId: "u-1",
        role: "OWNER",
        tenantId: "t-1",
        tenantSlug: "al-ikhlas",
        accessToken: "jwt-123",
      });
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const repo = new DonationRepository("http://127.0.0.1:2000");

      fetchMock
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              data: [makeBackendCampaign()],
              meta: { pagination: { page: 1, limit: 10, total: 1 } },
            }),
            { status: 200 },
          ),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makeBackendCampaign() }), {
            status: 201,
          }),
        )
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              data: makeBackendCampaign({ status: "PAUSED" }),
            }),
            { status: 200 },
          ),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ data: makeBackendDonation() }), {
            status: 201,
          }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ message: "Not Found" }), {
            status: 404,
          }),
        )
        .mockRejectedValueOnce(new Error("ECONNREFUSED"));

      // Act
      const camps = await repo.paginateCampaigns({ page: 1, limit: 10 });
      const createdCamp = await repo.createCampaign(
        {
          fundId: UUID_FUND,
          title: "Renovasi",
          targetAmount: 10_000_000,
          startDate: "2026-12-01",
        },
        "idem-camp-header",
      );
      const updatedCamp = await repo.updateCampaignStatus(
        UUID_CAMPAIGN,
        "PAUSED",
      );
      const checkout = await repo.createDonationCheckout(
        {
          campaignId: UUID_CAMPAIGN,
          donorName: "Hamba Allah",
          isAnonymous: true,
          amount: 50_000,
          paymentMethod: "QRIS",
        },
        "idem-checkout-header",
      );
      const missingDon = await repo.getDonationById(UUID_DONATION);
      const networkErr = await repo.paginateDonations({ page: 1, limit: 10 });

      // Assert
      expect(camps.isSuccess).toBe(true);
      expect(createdCamp.isSuccess).toBe(true);
      expect(updatedCamp.isSuccess).toBe(true);
      expect(checkout.isSuccess).toBe(true);
      expect(missingDon.isSuccess).toBe(true);
      expect(missingDon.getValue()).toBeNull();
      expect(networkErr.isFailure).toBe(true);
      expect(networkErr.getError()).toBeInstanceOf(ApiError);

      // Verify Idempotency-Key forwarded on POST checkout
      const checkoutCallHeaders = fetchMock.mock.calls[3]?.[1]?.headers as
        | Record<string, string>
        | undefined;
      expect(checkoutCallHeaders?.[IDEMPOTENCY_KEY_HEADER]).toBe(
        "idem-checkout-header",
      );
    });

    it("handles HTTP requests in DonationController (positive & negative)", async () => {
      // Arrange
      getAuthContextMock.mockResolvedValue({
        userId: "u-1",
        role: "OWNER",
        tenantId: "t-1",
        accessToken: "jwt-123",
      });
      const repo = makeMockDonationRepo();
      const controller = new DonationController({
        paginateCampaignsUseCase: new PaginateCampaignsUseCase(repo),
        createCampaignUseCase: new CreateCampaignUseCase(repo),
        updateCampaignStatusUseCase: new UpdateCampaignStatusUseCase(repo),
        paginateDonationsUseCase: new PaginateDonationsUseCase(repo),
        createDonationCheckoutUseCase: new CreateDonationCheckoutUseCase(repo),
        getDonationStatusUseCase: new GetDonationStatusUseCase(repo),
        donationRepository: repo,
      });

      // Act
      const listCampRes = await controller.paginateCampaigns(
        new Request("http://localhost/api/campaigns?page=1&limit=10"),
      );
      const detailCampRes = await controller.getCampaignById(
        new Request(`http://localhost/api/campaigns/${UUID_CAMPAIGN}`),
        { id: UUID_CAMPAIGN },
      );
      const badUuidRes = await controller.getCampaignById(
        new Request("http://localhost/api/campaigns/bad"),
        { id: "bad" },
      );
      const createCampRes = await controller.createCampaign(
        new Request("http://localhost/api/campaigns", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": "idem-1",
          },
          body: JSON.stringify({
            fundId: UUID_FUND,
            title: "Infaq Ramadhan",
            targetAmount: 25_000_000,
            startDate: "2026-12-01",
          }),
        }),
      );
      const patchStatusRes = await controller.updateCampaignStatus(
        new Request(`http://localhost/api/campaigns/${UUID_CAMPAIGN}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "PAUSED" }),
        }),
        { id: UUID_CAMPAIGN },
      );
      const checkoutRes = await controller.createDonationCheckout(
        new Request("http://localhost/api/donations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId: UUID_CAMPAIGN,
            donorName: "Fulan",
            amount: 100_000,
            paymentMethod: "QRIS",
          }),
        }),
      );
      const statusRes = await controller.getDonationStatus(
        new Request(`http://localhost/api/donations/${UUID_DONATION}`),
        { id: UUID_DONATION },
      );

      // Assert
      expect(listCampRes.status).toBe(200);
      expect(detailCampRes.status).toBe(200);
      expect(badUuidRes.status).toBe(400);
      expect(createCampRes.status).toBe(201);
      expect(patchStatusRes.status).toBe(200);
      expect(checkoutRes.status).toBe(201);
      expect(statusRes.status).toBe(200);
    });
  });

  describe("Digital Receipt & Recurring Pledges (Triple-A)", () => {
    it("GetDonationReceiptUseCase & GetDonorAnnualSummaryUseCase bekerja pada jalur positif & negatif", async () => {
      // Arrange
      const repo = makeMockDonationRepo();
      const receiptUc = new GetDonationReceiptUseCase(repo);
      const summaryUc = new GetDonorAnnualSummaryUseCase(repo);
      const ownerCtx = {
        userId: "u-1",
        tenantId: "t-1",
        role: "OWNER",
      };

      // Act — Positif
      const receiptRes = await receiptUc.execute({
        context: ownerCtx,
        donationId: UUID_DONATION,
      });
      const summaryRes = await summaryUc.execute({
        context: ownerCtx,
        query: { donorName: "Ahmad Fauzi", year: 2026 },
      });

      // Assert — Positif
      expect(receiptRes.isSuccess).toBe(true);
      expect(receiptRes.getValue().formattedAmount).toBe("Rp 500.000");
      expect(summaryRes.isSuccess).toBe(true);
      expect(summaryRes.getValue().totalAmount).toBe(750_000);
      expect(summaryRes.getValue().formattedTotalAmount).toBe("Rp 750.000");

      // Act & Assert — Negatif (404 receipt tidak ditemukan & tahun tidak valid)
      vi.mocked(repo.getDonationReceipt).mockResolvedValueOnce(Result.ok(null));
      const missingRes = await receiptUc.execute({
        context: ownerCtx,
        donationId: UUID_DONATION,
      });
      expect(missingRes.isFailure).toBe(true);
      expect(missingRes.getError().statusCode).toBe(404);

      const badYearRes = await summaryUc.execute({
        context: ownerCtx,
        query: { donorName: "Ahmad", year: 1990 },
      });
      expect(badYearRes.isFailure).toBe(true);
      expect(badYearRes.getError().statusCode).toBe(400);
    });

    it("CreatePledgeUseCase, PaginatePledgesUseCase, validator, & DonationController receipt/pledges (positif & negatif)", async () => {
      // Arrange
      const repo = makeMockDonationRepo();
      const createPledgeUc = new CreatePledgeUseCase(repo);
      const paginatePledgesUc = new PaginatePledgesUseCase(repo);
      const treasurerCtx = {
        userId: "u-2",
        tenantId: "t-1",
        role: "TREASURER",
      };

      // Act & Assert — Validator positif vs negatif (tolak float & nominal <= 0)
      expect(
        createPledgeSchema.safeParse({
          campaignId: UUID_CAMPAIGN,
          donorName: "H. Ahmad Fauzi",
          amount: 250_000,
          frequency: "MONTHLY",
          nextDueDate: "2027-01-05",
        }).success,
      ).toBe(true);
      expect(
        createPledgeSchema.safeParse({
          campaignId: UUID_CAMPAIGN,
          donorName: "H. Ahmad",
          amount: 250.5,
          frequency: "MONTHLY",
          nextDueDate: "2027-01-05",
        }).success,
      ).toBe(false);

      // Act — UseCase positif
      const createdRes = await createPledgeUc.execute({
        context: treasurerCtx,
        dto: {
          campaignId: UUID_CAMPAIGN,
          donorName: "H. Ahmad Fauzi",
          donorContact: "081234567890",
          amount: 250_000,
          frequency: "MONTHLY",
          nextDueDate: "2027-01-05",
        },
        idempotencyKey: "idem-pledge-1",
      });
      const listedRes = await paginatePledgesUc.execute({
        context: treasurerCtx,
        query: { page: 1, limit: 10 },
      });

      // Assert — Positif
      expect(createdRes.isSuccess).toBe(true);
      expect(createdRes.getValue().formattedAmount).toBe("Rp 250.000");
      expect(listedRes.isSuccess).toBe(true);
      expect(listedRes.getValue().items).toHaveLength(1);

      // Act & Assert — Negatif: AUDITOR ditolak 403 saat membuat ikrar, nominal 0 ditolak
      const auditorRes = await createPledgeUc.execute({
        context: { userId: "u-aud", tenantId: "t-1", role: "AUDITOR" },
        dto: {
          campaignId: UUID_CAMPAIGN,
          donorName: "H. Ahmad",
          amount: 100_000,
          frequency: "MONTHLY",
          nextDueDate: "2027-01-05",
        },
      });
      expect(auditorRes.isFailure).toBe(true);
      expect(auditorRes.getError().statusCode).toBe(403);

      const zeroRes = await createPledgeUc.execute({
        context: treasurerCtx,
        dto: {
          campaignId: UUID_CAMPAIGN,
          donorName: "H. Ahmad",
          amount: 0,
          frequency: "MONTHLY",
          nextDueDate: "2027-01-05",
        },
      });
      expect(zeroRes.isFailure).toBe(true);

      // Controller endpoints: GET receipt, GET pledges, POST pledges
      getAuthContextMock.mockResolvedValue({
        userId: "u-2",
        tenantId: "t-1",
        role: "TREASURER",
        accessToken: "jwt-123",
      });
      const controller = new DonationController({
        paginateCampaignsUseCase: new PaginateCampaignsUseCase(repo),
        createCampaignUseCase: new CreateCampaignUseCase(repo),
        updateCampaignStatusUseCase: new UpdateCampaignStatusUseCase(repo),
        paginateDonationsUseCase: new PaginateDonationsUseCase(repo),
        createDonationCheckoutUseCase: new CreateDonationCheckoutUseCase(repo),
        getDonationStatusUseCase: new GetDonationStatusUseCase(repo),
        getDonationReceiptUseCase: new GetDonationReceiptUseCase(repo),
        createPledgeUseCase: new CreatePledgeUseCase(repo),
        paginatePledgesUseCase: new PaginatePledgesUseCase(repo),
        donationRepository: repo,
      });

      const receiptHttpRes = await controller.getDonationReceipt(
        new Request(`http://localhost/api/donations/${UUID_DONATION}/receipt`),
        { id: UUID_DONATION },
      );
      const listPledgesHttpRes = await controller.paginatePledges(
        new Request("http://localhost/api/pledges?page=1&limit=10"),
      );
      const createPledgeHttpRes = await controller.createPledge(
        new Request("http://localhost/api/pledges", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId: UUID_CAMPAIGN,
            donorName: "H. Ahmad Fauzi",
            amount: 250_000,
            frequency: "MONTHLY",
            nextDueDate: "2027-01-05",
          }),
        }),
      );

      expect(receiptHttpRes.status).toBe(200);
      expect(listPledgesHttpRes.status).toBe(200);
      expect(createPledgeHttpRes.status).toBe(201);
    });
  });
});
