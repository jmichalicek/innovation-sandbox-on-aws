// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0

import { useState } from "react";
import {
  Box,
  Button,
  ColumnLayout,
  Container,
  FormField,
  Header,
  SpaceBetween,
  StatusIndicator,
} from "@cloudscape-design/components";

import {
  isExpiredLease,
  isFrozenLease,
  isMonitoredLease,
  LeaseWithLeaseId,
} from "@amzn/innovation-sandbox-commons/data/lease/lease";
import { AccountLoginLink } from "@amzn/innovation-sandbox-frontend/components/AccountLoginLink";
import { BudgetProgressBar } from "@amzn/innovation-sandbox-frontend/components/BudgetProgressBar";
import { Divider } from "@amzn/innovation-sandbox-frontend/components/Divider";
import { DurationStatus } from "@amzn/innovation-sandbox-frontend/components/DurationStatus";
import { LeaseStatusBadge } from "@amzn/innovation-sandbox-frontend/domains/leases/components/LeaseStatusBadge";
import { useTerminateLease } from "@amzn/innovation-sandbox-frontend/domains/leases/hooks";
import { getLeaseExpiryInfo } from "@amzn/innovation-sandbox-frontend/helpers/LeaseExpiryInfo";
import { useModal } from "@amzn/innovation-sandbox-frontend/hooks/useModal";

interface LeasePanelProps {
  lease: LeaseWithLeaseId;
}

export const LeasePanel = ({ lease }: LeasePanelProps) => {
  const { showModal, hideModal } = useModal();
  const { mutateAsync: terminateLease, isPending: isTerminating } =
    useTerminateLease();
  const [error, setError] = useState<string | null>(null);

  const canTerminate =
    isMonitoredLease(lease) || isFrozenLease(lease);

  const handleTerminate = () => {
    showModal({
      header: "Terminate lease",
      content: (
        <SpaceBetween size="m">
          <Box>
            Are you sure you want to terminate this lease? This action cannot be
            undone. Your sandbox account will be cleaned up and returned to the
            pool.
          </Box>
        </SpaceBetween>
      ),
      footer: (
        <Box float="right">
          <SpaceBetween direction="horizontal" size="xs">
            <Button variant="link" onClick={() => hideModal()}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                try {
                  setError(null);
                  await terminateLease(lease.leaseId);
                  hideModal();
                } catch {
                  setError("Failed to terminate lease. Please try again.");
                }
              }}
            >
              Terminate
            </Button>
          </SpaceBetween>
        </Box>
      ),
    });
  };

  return (
    <Container data-shadow>
      <SpaceBetween size="l">
        <Header
          variant="h3"
          actions={
            <>
              {lease.status === "Active" && (
                <SpaceBetween direction="horizontal" size="xs">
                  <AccountLoginLink
                    accountId={lease.awsAccountId}
                    variant="normal"
                  />
                  <Button
                    variant="normal"
                    onClick={handleTerminate}
                    loading={isTerminating}
                  >
                    Terminate
                  </Button>
                </SpaceBetween>
              )}

              {lease.status === "Frozen" && canTerminate && (
                <Button
                  variant="normal"
                  onClick={handleTerminate}
                  loading={isTerminating}
                >
                  Terminate
                </Button>
              )}

              {lease.status === "PendingApproval" && (
                <StatusIndicator type="info">
                  Your account is pending approval
                </StatusIndicator>
              )}
            </>
          }
          description={<LeaseStatusBadge lease={lease} />}
        >
          {lease.originalLeaseTemplateName || `Lease ${lease.uuid}`}
        </Header>
        {error && (
          <StatusIndicator type="error">{error}</StatusIndicator>
        )}
        <Divider marginBottom="s" />
        <ColumnLayout columns={4} variant="text-grid">
          <Box>
            <FormField label="AWS Account ID" />
            {isMonitoredLease(lease) ? (
              lease.awsAccountId
            ) : (
              <StatusIndicator type="warning">
                No account assigned{" "}
                {lease.status === "PendingApproval" && "yet"}
              </StatusIndicator>
            )}
          </Box>

          <Box>
            <FormField label="Expiry" />
            <DurationStatus {...getLeaseExpiryInfo(lease)} />
          </Box>

          <Box>
            <FormField label="Budget" />
            <SpaceBetween size="m">
              <BudgetProgressBar
                currentValue={
                  isMonitoredLease(lease) || isExpiredLease(lease)
                    ? lease.totalCostAccrued
                    : 0
                }
                maxValue={lease.maxSpend}
              />
            </SpaceBetween>
          </Box>
        </ColumnLayout>
      </SpaceBetween>
    </Container>
  );
};
